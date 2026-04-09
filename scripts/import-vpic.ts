#!/usr/bin/env tsx
/**
 * scripts/import-vpic.ts
 *
 * NHTSA vPIC source module.
 *
 * Fetches car models for a given make from the NHTSA vPIC API.
 * Endpoint: GET /vehicles/GetModelsForMakeId/{nhtsaId}?format=json
 *
 * NOTE: NHTSA does NOT return year data — only model names.
 *       Year filtering (1981-2025) is not possible at this source.
 *       All returned models are included; the orchestrator merges with
 *       year-aware sources (CarQuery, Wikidata).
 *
 * Standalone test:
 *   npx tsx scripts/import-vpic.ts --make="BMW"
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ModelEntry {
  /** Canonical display name (title-cased, as returned by API) */
  name: string;
  /** Lowercase normalized key for deduplication */
  normalizedKey: string;
  firstYear?: number;
  lastYear?: number;
}

interface NhtsaAllMake {
  Make_ID: number;
  Make_Name: string;
}

interface NhtsaModel {
  Make_ID: number;
  Make_Name: string;
  Model_ID: number;
  Model_Name: string;
}

// ── Normalization ─────────────────────────────────────────────────────────────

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

// ── HTTP helpers ──────────────────────────────────────────────────────────────

const NHTSA_BASE = 'https://vpic.nhtsa.dot.gov/api/vehicles';
const RETRY_DELAYS_MS = [1000, 2000, 4000];

async function fetchJson<T>(url: string): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'OLX2-CatalogImporter/1.0' },
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      if (attempt < RETRY_DELAYS_MS.length) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
      }
    }
  }
  throw lastErr;
}

// ── Cache helpers ─────────────────────────────────────────────────────────────

function cacheDir(): string {
  return path.join(process.cwd(), 'tmp', 'catalog-cache', 'vpic');
}

function cacheKey(slug: string): string {
  return path.join(cacheDir(), `${slug}.json`);
}

function readCache<T>(slug: string): T | null {
  const p = cacheKey(slug);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
  } catch {
    return null;
  }
}

function writeCache(slug: string, data: unknown): void {
  fs.mkdirSync(cacheDir(), { recursive: true });
  fs.writeFileSync(cacheKey(slug), JSON.stringify(data), 'utf8');
}

// ── NHTSA make ID lookup ──────────────────────────────────────────────────────

let _allMakesCache: NhtsaAllMake[] | null = null;

async function getAllNhtsaMakes(): Promise<NhtsaAllMake[]> {
  if (_allMakesCache) return _allMakesCache;

  const cached = readCache<NhtsaAllMake[]>('__all_makes__');
  if (cached) {
    _allMakesCache = cached;
    return cached;
  }

  const url = `${NHTSA_BASE}/getallmakes?format=json`;
  const data = await fetchJson<{ Results: NhtsaAllMake[] }>(url);
  const makes = data.Results ?? [];
  writeCache('__all_makes__', makes);
  _allMakesCache = makes;
  return makes;
}

function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-–—_&]/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ── vPIC name alias map ───────────────────────────────────────────────────────
// Maps normalized canonical name → list of alternative normalized names to try.
// Used when our make name doesn't match NHTSA's Make_Name exactly.

const VPIC_NAME_ALIASES: Record<string, string[]> = {
  'ds automobiles':   ['ds'],
  'konigsegg':        ['koenigsegg'],
  'ssangyong kgm':    ['ssangyong', 'ssangyong kgm'],
  'ssangyong - kgm':  ['ssangyong', 'ssangyong kgm'],
  'lynk co':          ['lynk co', 'lynk and co'],
  'lynk  co':         ['lynk co', 'lynk and co'],
};

export async function resolveNhtsaMakeId(canonicalName: string): Promise<number | null> {
  const allMakes = await getAllNhtsaMakes();
  const target = normalizeName(canonicalName);

  // Build list of names to try: canonical + any aliases
  const aliases = VPIC_NAME_ALIASES[target] ?? [];
  const candidates = [target, ...aliases];

  for (const candidate of candidates) {
    // 1. Exact match
    for (const m of allMakes) {
      if (normalizeName(m.Make_Name) === candidate) return m.Make_ID;
    }

    // 2. Prefix match (e.g. "ssangyong" matches "ssangyong kgm")
    for (const m of allMakes) {
      const norm = normalizeName(m.Make_Name);
      if (norm.startsWith(candidate + ' ') || candidate.startsWith(norm + ' ')) {
        return m.Make_ID;
      }
    }
  }

  return null;
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Fetch models for a make from NHTSA vPIC.
 *
 * Strategy:
 *   1. Primary:  GetAllMakes → Make_ID → GetModelsForMakeId/{id}
 *      Works for US-registered makes (BMW, Ford, Toyota, etc.)
 *   2. Fallback: GetModelsForMake/{makeName}?format=json
 *      Works for EU-only makes not in GetAllMakes (SEAT, Skoda, Lada, etc.)
 *      Only cached when results are non-empty (avoid caching stale negatives).
 *
 * Returns [] if make not found in NHTSA via either path.
 */
export async function fetchVpicModels(
  canonicalMakeName: string,
  makeSlugStr: string,
): Promise<{ models: ModelEntry[]; payloadHash: string }> {
  // Check model cache first
  const cached = readCache<{ models: ModelEntry[]; payloadHash: string }>(makeSlugStr);
  if (cached) return cached;

  const nhtsaId = await resolveNhtsaMakeId(canonicalMakeName);
  const usingFallback = !nhtsaId;

  let rawData: { Results: NhtsaModel[] };

  if (nhtsaId) {
    // ── Primary path: exact Make_ID lookup ──────────────────────────────────
    const url = `${NHTSA_BASE}/GetModelsForMakeId/${nhtsaId}?format=json`;
    try {
      rawData = await fetchJson<{ Results: NhtsaModel[] }>(url);
    } catch {
      return { models: [], payloadHash: '' };
    }
  } else {
    // ── Fallback path: name-based lookup ────────────────────────────────────
    // Handles EU-only makes (SEAT, Skoda, Lada, Trabant, etc.) that are absent
    // from GetAllMakes but may still have model data in vPIC by name.
    // NOTE: GetModelsForMake does a substring/fuzzy match, so we MUST filter
    // results by exact Make_Name to avoid false positives (e.g. "Seat" would
    // also return "SEATTLE TINY HOMES" and "Southeastern Seating").
    console.warn(
      `[vpic] Make_ID not found for "${canonicalMakeName}", trying GetModelsForMake fallback`,
    );
    const url = `${NHTSA_BASE}/GetModelsForMake/${encodeURIComponent(canonicalMakeName)}?format=json`;
    let fallbackRaw: { Results: NhtsaModel[] };
    try {
      fallbackRaw = await fetchJson<{ Results: NhtsaModel[] }>(url);
    } catch {
      return { models: [], payloadHash: '' };
    }

    const beforeFilter = (fallbackRaw.Results ?? []).length;
    // Filter to exact make name match only
    const targetNorm = normalizeName(canonicalMakeName);
    const filtered = (fallbackRaw.Results ?? []).filter(
      (r) => normalizeName(r.Make_Name ?? '') === targetNorm,
    );

    if (beforeFilter > 0 && filtered.length === 0) {
      const top3 = [...new Set((fallbackRaw.Results ?? []).map((r) => r.Make_Name))]
        .slice(0, 3)
        .join(', ');
      console.warn(
        `[vpic] fallback returned ${beforeFilter} results but 0 match exact Make_Name for "${canonicalMakeName}" (found: ${top3})`,
      );
    }

    rawData = { Results: filtered };
  }

  const rawStr = JSON.stringify(rawData);
  const payloadHash = crypto.createHash('sha256').update(rawStr).digest('hex').slice(0, 16);

  const seen = new Set<string>();
  const models: ModelEntry[] = [];

  for (const r of rawData.Results ?? []) {
    const name = (r.Model_Name ?? '').trim();
    if (!name) continue;
    const key = normalizeModelName(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    models.push({ name, normalizedKey: key });
  }

  const result = { models, payloadHash };

  // For the fallback path, only cache when results are non-empty.
  // This avoids persisting a stale "0 models" cache for makes that NHTSA
  // might add later, while still caching successful fallback lookups.
  if (!usingFallback || models.length > 0) {
    writeCache(makeSlugStr, result);
  }

  return result;
}

// ── Standalone CLI ────────────────────────────────────────────────────────────

if (process.argv[1]?.endsWith('import-vpic.ts') || process.argv[1]?.endsWith('import-vpic.js')) {
  const makeArg = process.argv.find((a) => a.startsWith('--make='))?.split('=')[1] ?? 'BMW';
  const slugArg = makeArg.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  console.log(`\n🔍  NHTSA vPIC — models for "${makeArg}"\n`);

  // Resolve Make_ID first so we can report structured diagnostics
  resolveNhtsaMakeId(makeArg).then(async (nhtsaId) => {
    const usedFallback = !nhtsaId;
    let beforeFilter = 0;
    let afterFilter = 0;
    let top3MakeNames: string[] = [];

    if (usedFallback) {
      // Probe the fallback endpoint to capture before/after filter counts
      const url = `${NHTSA_BASE}/GetModelsForMake/${encodeURIComponent(makeArg)}?format=json`;
      try {
        const raw = await fetchJson<{ Results: NhtsaModel[] }>(url);
        beforeFilter = (raw.Results ?? []).length;
        const targetNorm = normalizeName(makeArg);
        afterFilter = (raw.Results ?? []).filter(
          (r) => normalizeName(r.Make_Name ?? '') === targetNorm,
        ).length;
        if (beforeFilter > 0 && afterFilter === 0) {
          top3MakeNames = [...new Set((raw.Results ?? []).map((r) => r.Make_Name))].slice(0, 3);
        }
      } catch (e) {
        console.warn(`   fallback fetch error: ${e}`);
      }
    }

    // Run the full fetchVpicModels (uses cache if already populated)
    const { models, payloadHash } = await fetchVpicModels(makeArg, slugArg);

    // Structured output
    console.log(`   make         : ${makeArg}`);
    console.log(`   makeId       : ${nhtsaId ?? 'null'}`);
    console.log(`   usedFallback : ${usedFallback}`);
    console.log(`   beforeFilter : ${beforeFilter}`);
    console.log(`   afterFilter  : ${afterFilter}`);
    console.log(`   payloadHash  : ${payloadHash || '(empty)'}`);
    console.log(`   modelCount   : ${models.length}`);

    if (top3MakeNames.length > 0) {
      console.log(`   top Make_Names in fallback response: ${top3MakeNames.join(', ')}`);
    }

    models.slice(0, 20).forEach((m) => console.log(`   - ${m.name}  [${m.normalizedKey}]`));
    if (models.length > 20) console.log(`   ... and ${models.length - 20} more`);
  });
}
