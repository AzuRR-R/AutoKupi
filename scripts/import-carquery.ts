#!/usr/bin/env tsx
/**
 * scripts/import-carquery.ts
 *
 * CarQuery API source module.
 *
 * Fetches car models for a given make from the CarQuery public API.
 * Endpoint: GET https://www.carqueryapi.com/api/0.3/?cmd=getModels&make={slug}&callback=
 *
 * CarQuery returns JSONP. We strip the wrapper to get JSON.
 * Each model row has model_name + model_year (first year of that trim).
 * We group by model_name, track min/max year, and filter to 1981-2025.
 *
 * Lockout behaviour:
 *   - On denied (HTTP 401/403/429, or body contains "denied"/"forbidden"/
 *     "access denied"/"cloudflare"): mark CarQuery as LOCKED for this run
 *     (or for cooldownMs if stopOnDenied=false).
 *   - All subsequent calls return { models: [], payloadHash: '' } immediately.
 *   - Exponential backoff + jitter only for network errors / 5xx / timeout.
 *   - Generic HTML (5xx pages, etc.) → skip candidate, no lock.
 *
 * Configuration (call configureCarQuery() from import-catalog.ts before first use):
 *   cooldownMs    — lockout duration (default 30 min). Ignored when stopOnDenied=true.
 *   minDelayMs    — minimum delay between requests (default 1200 ms).
 *   stopOnDenied  — if true (default), lock for entire run on first denied.
 *
 * Testing:
 *   CARQUERY_FORCE_DENIED=1 npx tsx scripts/import-carquery.ts --make="BMW" --slug="bmw"
 *
 * Standalone test:
 *   npx tsx scripts/import-carquery.ts --make="BMW" --slug="bmw"
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import https from 'node:https';
import type { ModelEntry } from './import-vpic.js';

export type { ModelEntry };

// ── Constants ─────────────────────────────────────────────────────────────────

const CQ_BASE = 'https://www.carqueryapi.com/api/0.3/';
const YEAR_MIN = 1981;
const YEAR_MAX = 2025;

// Backoff for network / 5xx / timeout errors (NOT for denied)
const BACKOFF_BASE_MS = 1_500;
const BACKOFF_MAX_MS = 30_000;
const BACKOFF_JITTER_MS = 500;
const MAX_RETRIES = 3;

// ── Runtime config (set via configureCarQuery()) ──────────────────────────────

interface CarQueryRuntimeConfig {
  cooldownMs: number;
  minDelayMs: number;
  stopOnDenied: boolean;
}

const _config: CarQueryRuntimeConfig = {
  cooldownMs: 1_800_000, // 30 min default
  minDelayMs: 1_200,     // 1.2 s default
  stopOnDenied: true,    // lock for entire run by default
};

export interface CarQueryConfig {
  /** Lockout duration in ms after first denied (default 1 800 000 = 30 min).
   *  Ignored when stopOnDenied=true. */
  cooldownMs?: number;
  /** Minimum delay between CarQuery HTTP requests in ms (default 1200). */
  minDelayMs?: number;
  /** If true (default), lock CarQuery for the entire run on first denied.
   *  Pass false to use cooldownMs-based timed lockout instead. */
  stopOnDenied?: boolean;
}

/**
 * Configure the CarQuery module.
 * Must be called from import-catalog.ts before the first fetchCarQueryModels() call.
 */
export function configureCarQuery(opts: CarQueryConfig): void {
  if (opts.cooldownMs !== undefined) _config.cooldownMs = opts.cooldownMs;
  if (opts.minDelayMs !== undefined) _config.minDelayMs = opts.minDelayMs;
  if (opts.stopOnDenied !== undefined) _config.stopOnDenied = opts.stopOnDenied;
}

// ── Global lockout state ──────────────────────────────────────────────────────

let _carqueryLockedUntil = 0;
let _carqueryDeniedCount = 0;
let _carqueryLockedAtMake: string | null = null;
let _carquerySkippedDueToLockCount = 0;

export interface CarQueryStats {
  /** Number of times a denied response was received. */
  deniedCount: number;
  /** Canonical make name that first triggered the lockout. */
  lockedAtMake: string | null;
  /** Epoch ms until which CarQuery is locked (Number.MAX_SAFE_INTEGER = permanent). */
  lockedUntil: number;
  /** Number of fetchCarQueryModels() calls skipped because of the lockout. */
  skippedDueToLockCount: number;
}

/** Returns true if CarQuery is currently locked (denied was received). */
export function isCarQueryLocked(): boolean {
  return Date.now() < _carqueryLockedUntil;
}

/** Returns a snapshot of CarQuery lockout counters for use in the CLI summary. */
export function getCarQueryStats(): CarQueryStats {
  return {
    deniedCount: _carqueryDeniedCount,
    lockedAtMake: _carqueryLockedAtMake,
    lockedUntil: _carqueryLockedUntil,
    skippedDueToLockCount: _carquerySkippedDueToLockCount,
  };
}

function _lockCarQuery(makeName: string, candidate: string, reason: string): void {
  _carqueryDeniedCount++;
  if (!_carqueryLockedAtMake) _carqueryLockedAtMake = makeName;
  _carqueryLockedUntil = _config.stopOnDenied
    ? Number.MAX_SAFE_INTEGER
    : Date.now() + _config.cooldownMs;

  const lockDesc = _config.stopOnDenied
    ? 'for this entire run'
    : `for ${Math.round(_config.cooldownMs / 60_000)} min`;

  console.warn(
    `[carquery] 🔒 LOCKED ${lockDesc} — ${reason} for make "${makeName}" (slug: "${candidate}"). ` +
    `Remaining makes will use vPIC + Wikidata only.`,
  );
}

// ── Denied detection ──────────────────────────────────────────────────────────

/**
 * Returns true if the response body indicates an explicit access denial.
 * Does NOT trigger on generic HTML/5xx — only on explicit auth/rate-limit signals.
 */
function isDeniedBody(body: string): boolean {
  const lower = body.toLowerCase();
  return (
    // JSON error payload with "denied"
    (body.includes('"error"') && lower.includes('denied')) ||
    // Explicit access-denied phrases
    lower.includes('access denied') ||
    lower.includes('forbidden') ||
    lower.includes('cloudflare')
  );
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────

/** Thrown for HTTP 4xx / 5xx responses so callers can distinguish from network errors. */
class HttpError extends Error {
  constructor(public readonly status: number) {
    super(`HTTP ${status}`);
    this.name = 'HttpError';
  }
}

let _lastRequestTime = 0;

/**
 * Fetches a URL with:
 *   - Minimum inter-request delay (_config.minDelayMs)
 *   - Exponential backoff + jitter for 5xx / network / timeout errors
 *   - Immediate throw (no retry) for 4xx errors
 */
async function throttledFetch(url: string): Promise<string> {
  const now = Date.now();
  const wait = _config.minDelayMs - (now - _lastRequestTime);
  if (wait > 0) await new Promise<void>((r) => setTimeout(r, wait));
  _lastRequestTime = Date.now();

  let lastErr: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await new Promise<string>((resolve, reject) => {
        const req = https.get(url, {
          headers: {
            'Referer': 'https://www.carqueryapi.com/',
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/javascript, */*; q=0.01',
            'Accept-Language': 'en-US,en;q=0.9',
            'X-Requested-With': 'XMLHttpRequest',
          },
        }, (res) => {
          const status = res.statusCode ?? 0;

          if (status >= 400 && status < 500) {
            // 4xx: do NOT retry — throw immediately so caller can decide to lock
            res.resume();
            reject(new HttpError(status));
            return;
          }

          if (status >= 500) {
            // 5xx: will be retried with exponential backoff
            res.resume();
            reject(new HttpError(status));
            return;
          }

          let data = '';
          res.setEncoding('utf8');
          res.on('data', (chunk: string) => { data += chunk; });
          res.on('end', () => resolve(data));
        });

        req.setTimeout(20_000, () => { req.destroy(); reject(new Error('timeout')); });
        req.on('error', reject);
      });
    } catch (err) {
      lastErr = err;

      // 4xx: throw immediately, no retry
      if (err instanceof HttpError && err.status >= 400 && err.status < 500) {
        throw err;
      }

      // 5xx / network / timeout: exponential backoff + jitter
      if (attempt < MAX_RETRIES) {
        const baseDelay = BACKOFF_BASE_MS * Math.pow(2, attempt);
        const jitter = Math.random() * BACKOFF_JITTER_MS;
        const delay = Math.min(baseDelay + jitter, BACKOFF_MAX_MS);
        console.warn(
          `[carquery] retry ${attempt + 1}/${MAX_RETRIES} after ${Math.round(delay)}ms — ${err}`,
        );
        await new Promise<void>((r) => setTimeout(r, delay));
      }
    }
  }

  throw lastErr;
}

// ── Normalization (same as import-vpic) ──────────────────────────────────────

export function normalizeModelName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-–—_]/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function modelSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ── CarQuery make slug candidates ─────────────────────────────────────────────
// For each make slug, an ordered list of CarQuery slugs to try.
// The first one that returns a valid Models[] array wins.
// If a slug is not in this map, the make slug itself is tried as-is.

const CQ_SLUG_CANDIDATES: Record<string, string[]> = {
  'alfa-romeo':       ['alfa-romeo', 'alfa romeo'],
  'mercedes-benz':    ['mercedes-benz'],
  'rolls-royce':      ['rolls-royce'],
  'land-rover':       ['land-rover'],
  'aston-martin':     ['aston-martin'],
  'ds-automobiles':   ['ds', 'ds-automobiles'],
  'ssangyong-kgm':    ['ssangyong', 'kgm', 'ssangyong-kgm'],
  'skoda':            ['skoda', 'skoda-auto'],
  'seat':             ['seat', 'se-at'],
  'citroen':          ['citroen', 'citroën'],
  'konigsegg':        ['koenigsegg', 'konigsegg'],
  'great-wall':       ['great-wall', 'great-wall-motors', 'gwm'],
  'gwm':              ['gwm', 'great-wall', 'great-wall-motors'],
  'baic':             ['baic', 'beijing-auto', 'beiqi'],
  'foton':            ['foton', 'beiqi-foton', 'foton-motor'],
  'lynk-co':          ['lynk-co', 'lynk-and-co', 'lynkco'],
};

/** Returns ordered list of CarQuery slugs to try for a given make slug. */
export function getCqCandidates(makeSlug: string): string[] {
  return CQ_SLUG_CANDIDATES[makeSlug] ?? [makeSlug];
}

// ── JSONP parser ──────────────────────────────────────────────────────────────

interface CqModel {
  model_id: string;
  model_make_id: string;
  model_name: string;
  model_year: string;
  model_trim?: string;
}

function parseJsonp(raw: string): { Models: CqModel[] } | null {
  // CarQuery returns: ({"Models":[...]}) or ?({"Models":[...]}) or {"Models":[...]}
  // Strategy: find the first '{' and the last '}', extract that substring.
  const first = raw.indexOf('{');
  const last = raw.lastIndexOf('}');
  if (first === -1 || last === -1 || last <= first) return null;

  const jsonStr = raw.slice(first, last + 1);
  try {
    return JSON.parse(jsonStr) as { Models: CqModel[] };
  } catch {
    return null;
  }
}

// ── Cache helpers ─────────────────────────────────────────────────────────────

function cacheDir(): string {
  return path.join(process.cwd(), 'tmp', 'catalog-cache', 'carquery');
}

function readCache<T>(key: string): T | null {
  const p = path.join(cacheDir(), `${key}.json`);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
  } catch {
    return null;
  }
}

function writeCache(key: string, data: unknown): void {
  fs.mkdirSync(cacheDir(), { recursive: true });
  fs.writeFileSync(path.join(cacheDir(), `${key}.json`), JSON.stringify(data), 'utf8');
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Fetch models for a make from CarQuery API.
 * Filters to years 1981-2025.
 * Returns { models: [], payloadHash: '' } if:
 *   - CarQuery is globally locked (denied was received earlier this run)
 *   - Make not found in CarQuery
 *   - API error
 *
 * Never caches denied responses.
 */
export async function fetchCarQueryModels(
  canonicalMakeName: string,
  makeSlugStr: string,
): Promise<{ models: ModelEntry[]; payloadHash: string }> {
  // ── Check global lockout ──────────────────────────────────────────────────
  if (isCarQueryLocked()) {
    _carquerySkippedDueToLockCount++;
    return { models: [], payloadHash: '' };
  }

  // ── Check cache (only valid/successful responses are cached) ─────────────
  const cached = readCache<{ models: ModelEntry[]; payloadHash: string }>(makeSlugStr);
  if (cached) return cached;

  // ── Try each candidate slug in order ──────────────────────────────────────
  const candidates = getCqCandidates(makeSlugStr);

  for (const candidate of candidates) {
    // Re-check lock before each candidate (concurrent safety with high concurrency)
    if (isCarQueryLocked()) {
      _carquerySkippedDueToLockCount++;
      return { models: [], payloadHash: '' };
    }

    const url = `${CQ_BASE}?cmd=getModels&make=${encodeURIComponent(candidate)}&callback=`;

    // ── CARQUERY_FORCE_DENIED env var — simulate denied for testing ────────
    let rawText: string;
    if (process.env.CARQUERY_FORCE_DENIED === '1') {
      rawText = '{"error":"CarQuery API access has been denied."}';
    } else {
      try {
        rawText = await throttledFetch(url);
      } catch (err) {
        // HTTP 401 / 403 / 429 → explicit auth/rate-limit denial → LOCK
        if (
          err instanceof HttpError &&
          (err.status === 401 || err.status === 403 || err.status === 429)
        ) {
          _lockCarQuery(canonicalMakeName, candidate, `HTTP ${err.status}`);
          return { models: [], payloadHash: '' };
        }
        // Other errors (5xx exhausted, network, timeout) → skip this candidate
        console.warn(`[carquery] fetch failed for slug "${candidate}": ${err}`);
        continue;
      }
    }

    // ── Denied body detection → LOCK immediately, do NOT cache ───────────
    if (isDeniedBody(rawText)) {
      _lockCarQuery(canonicalMakeName, candidate, 'denied response in body');
      return { models: [], payloadHash: '' }; // Stop trying candidates immediately
    }

    // ── Guard: reject generic HTML responses (5xx pages, etc.) — no lock ─
    const trimmed = rawText.trimStart();
    if (trimmed.startsWith('<')) {
      console.warn(`[carquery] HTML response for slug "${candidate}" — skipping`);
      continue;
    }

    const payloadHash = crypto.createHash('sha256').update(rawText).digest('hex').slice(0, 16);

    // ── Guard: reject unparseable JSONP — do NOT cache ───────────────────
    const parsed = parseJsonp(rawText);
    if (!parsed || !Array.isArray(parsed.Models)) {
      console.warn(
        `[carquery] JSONP parse failed for slug "${candidate}". First 200 chars: ${rawText.slice(0, 200)}`,
      );
      continue;
    }

    // ── Success: log matched slug (only if it differs from make slug) ─────
    if (candidate !== makeSlugStr) {
      console.log(`[carquery] matched slug "${candidate}" for make "${makeSlugStr}"`);
    }

    // ── Group by model_name (no year filtering — getModels often omits year) ─
    const grouped = new Map<string, { name: string; key: string; firstYear?: number; lastYear?: number }>();

    for (const row of parsed.Models) {
      const name = (row.model_name ?? '').trim();
      if (!name) continue;

      const key = normalizeModelName(name);
      if (!key) continue;

      // model_year is often absent in getModels — include all entries regardless
      const year = row.model_year ? parseInt(row.model_year, 10) : undefined;
      const validYear = year && year >= YEAR_MIN && year <= YEAR_MAX ? year : undefined;

      const existing = grouped.get(key);
      if (existing) {
        if (validYear) {
          existing.firstYear = Math.min(existing.firstYear ?? validYear, validYear);
          existing.lastYear = Math.max(existing.lastYear ?? validYear, validYear);
        }
      } else {
        grouped.set(key, { name, key, firstYear: validYear, lastYear: validYear });
      }
    }

    const models: ModelEntry[] = Array.from(grouped.values()).map((g) => ({
      name: g.name,
      normalizedKey: g.key,
      firstYear: g.firstYear,
      lastYear: g.lastYear,
    }));

    // ── Cache after successful parse ──────────────────────────────────────
    const result = { models, payloadHash };
    writeCache(makeSlugStr, result);
    return result;
  }

  // All candidates failed — return empty without caching
  return { models: [], payloadHash: '' };
}

// ── Standalone CLI ────────────────────────────────────────────────────────────

if (process.argv[1]?.endsWith('import-carquery.ts') || process.argv[1]?.endsWith('import-carquery.js')) {
  const makeArg = process.argv.find((a) => a.startsWith('--make='))?.split('=')[1] ?? 'BMW';
  const slugArg = process.argv.find((a) => a.startsWith('--slug='))?.split('=')[1]
    ?? makeArg.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  // Parse CLI options for standalone mode
  const _cliCooldown = parseInt(
    (process.argv.find((a) => a.startsWith('--carquery-cooldown-ms=')) ?? '=1800000').split('=')[1],
    10,
  );
  const _cliMinDelay = parseInt(
    (process.argv.find((a) => a.startsWith('--carquery-min-delay-ms=')) ?? '=1200').split('=')[1],
    10,
  );

  configureCarQuery({
    cooldownMs: isNaN(_cliCooldown) ? 1_800_000 : _cliCooldown,
    minDelayMs: isNaN(_cliMinDelay) ? 1_200 : _cliMinDelay,
    stopOnDenied: !process.argv.includes('--no-carquery-stop-on-denied'),
  });

  console.log(`\n🔍  CarQuery — models for "${makeArg}" (slug: ${slugArg})\n`);
  if (process.env.CARQUERY_FORCE_DENIED === '1') {
    console.log('   ⚠️  CARQUERY_FORCE_DENIED=1 — simulating denied response\n');
  }

  fetchCarQueryModels(makeArg, slugArg).then(({ models, payloadHash }) => {
    const stats = getCarQueryStats();
    if (stats.deniedCount > 0) {
      console.log(`\n   🔒 CarQuery LOCKED at make: "${stats.lockedAtMake}"`);
      console.log(`   denied count       : ${stats.deniedCount}`);
      console.log(`   skipped due to lock: ${stats.skippedDueToLockCount}`);
    } else {
      console.log(`   hash : ${payloadHash}`);
      console.log(`   count: ${models.length}`);
      models.slice(0, 20).forEach((m) =>
        console.log(`   - ${m.name}  [${m.normalizedKey}]  ${m.firstYear ?? '?'}-${m.lastYear ?? '?'}`),
      );
      if (models.length > 20) console.log(`   ... and ${models.length - 20} more`);
    }
  });
}
