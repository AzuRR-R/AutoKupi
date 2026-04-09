#!/usr/bin/env tsx
/**
 * scripts/import-wikidata.ts
 *
 * Wikidata SPARQL source module (best-effort fallback).
 *
 * Queries Wikidata for car models produced by a given manufacturer.
 * Returns model names + optional inception/discontinued years.
 *
 * Rate limit: Wikidata allows ~5 req/s for anonymous users.
 * We use a 1.2s delay between requests to stay well within limits.
 *
 * Standalone test:
 *   npx tsx scripts/import-wikidata.ts --make="BMW"
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { ModelEntry } from './import-vpic.js';

export type { ModelEntry };

// ── Constants ─────────────────────────────────────────────────────────────────

const SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const YEAR_MIN = 1981;
const YEAR_MAX = 2025;
const REQUEST_DELAY_MS = 1200;
const RETRY_DELAYS_MS = [2000, 4000, 8000];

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

// ── Wikidata make label overrides ─────────────────────────────────────────────
// Some canonical names differ from Wikidata English labels.

const WD_LABEL_OVERRIDES: Record<string, string> = {
  'Alfa Romeo':       'Alfa Romeo',
  'Mercedes-Benz':    'Mercedes-Benz',
  'Rolls Royce':      'Rolls-Royce',
  'Land Rover':       'Land Rover',
  'Aston Martin':     'Aston Martin',
  'DS automobiles':   'DS Automobiles',
  'Ssangyong - KGM':  'SsangYong',
  'Lynk & Co':        'Lynk & Co',
  'Great Wall':       'Great Wall Motor',
  'MINI':             'Mini',
  'Volkswagen':       'Volkswagen',
};

function toWdLabel(canonicalName: string): string {
  return WD_LABEL_OVERRIDES[canonicalName] ?? canonicalName;
}

// ── SPARQL query builder ──────────────────────────────────────────────────────

function buildQuery(manufacturerLabel: string): string {
  // Escape double quotes in label
  const safe = manufacturerLabel.replace(/"/g, '\\"');

  return `
SELECT DISTINCT ?model ?modelLabel ?inception ?discontinued WHERE {
  # Find the manufacturer by English label
  ?manufacturer rdfs:label "${safe}"@en .
  ?manufacturer wdt:P31/wdt:P279* wd:Q786820 .

  # Find car models by this manufacturer
  ?model wdt:P31/wdt:P279* wd:Q3231690 .
  ?model wdt:P176 ?manufacturer .

  # Optional year data
  OPTIONAL { ?model wdt:P571 ?inception . }
  OPTIONAL { ?model wdt:P576 ?discontinued . }

  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,bs,hr,sr,de,fr" . }
}
LIMIT 300
`.trim();
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────

let _lastRequestTime = 0;

interface SparqlResult {
  results: {
    bindings: Array<{
      model: { value: string };
      modelLabel: { value: string };
      inception?: { value: string };
      discontinued?: { value: string };
    }>;
  };
}

async function runSparql(query: string): Promise<SparqlResult | null> {
  const now = Date.now();
  const wait = REQUEST_DELAY_MS - (now - _lastRequestTime);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  _lastRequestTime = Date.now();

  const url =
    SPARQL_ENDPOINT +
    '?query=' +
    encodeURIComponent(query) +
    '&format=json';

  let lastErr: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/sparql-results+json',
          'User-Agent': 'OLX2-CatalogImporter/1.0 (https://github.com/olx2)',
        },
        signal: AbortSignal.timeout(30_000),
      });
      if (res.status === 429 || res.status === 503) {
        // Rate limited — wait longer
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt] ?? 8000));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as SparqlResult;
    } catch (err) {
      lastErr = err;
      if (attempt < RETRY_DELAYS_MS.length) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
      }
    }
  }
  console.warn(`   [wikidata] SPARQL failed: ${String(lastErr)}`);
  return null;
}

// ── Year extraction ───────────────────────────────────────────────────────────

function extractYear(isoDate: string | undefined): number | undefined {
  if (!isoDate) return undefined;
  // Wikidata dates: "1975-01-01T00:00:00Z" or "+1975-01-01T00:00:00Z"
  const m = isoDate.match(/[+-]?(\d{4})-/);
  if (!m) return undefined;
  const y = parseInt(m[1], 10);
  return isNaN(y) ? undefined : y;
}

// ── Cache helpers ─────────────────────────────────────────────────────────────

function cacheDir(): string {
  return path.join(process.cwd(), 'tmp', 'catalog-cache', 'wikidata');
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
 * Fetch models for a make from Wikidata SPARQL.
 * Best-effort: returns [] on any error.
 * Filters to models with at least one year in 1981-2025 (or no year data).
 */
export async function fetchWikidataModels(
  canonicalMakeName: string,
  makeSlugStr: string,
): Promise<{ models: ModelEntry[]; payloadHash: string }> {
  // Check cache
  const cached = readCache<{ models: ModelEntry[]; payloadHash: string }>(makeSlugStr);
  if (cached) return cached;

  const wdLabel = toWdLabel(canonicalMakeName);
  const query = buildQuery(wdLabel);
  const rawHash = crypto.createHash('sha256').update(query).digest('hex').slice(0, 16);

  const sparqlResult = await runSparql(query);
  if (!sparqlResult) {
    return { models: [], payloadHash: rawHash };
  }

  const payloadHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(sparqlResult))
    .digest('hex')
    .slice(0, 16);

  const seen = new Set<string>();
  const models: ModelEntry[] = [];

  for (const binding of sparqlResult.results.bindings) {
    const rawLabel = (binding.modelLabel?.value ?? '').trim();
    if (!rawLabel) continue;

    // Skip Wikidata entity IDs (Q12345) — label service didn't resolve
    if (/^Q\d+$/.test(rawLabel)) continue;

    // Skip labels that are just the manufacturer name
    if (rawLabel.toLowerCase() === wdLabel.toLowerCase()) continue;

    const inceptionYear = extractYear(binding.inception?.value);
    const discontinuedYear = extractYear(binding.discontinued?.value);

    // Year filter: include if no year data, or if range overlaps 1981-2025
    if (inceptionYear && inceptionYear > YEAR_MAX) continue;
    if (discontinuedYear && discontinuedYear < YEAR_MIN) continue;

    const key = normalizeModelName(rawLabel);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    models.push({
      name: rawLabel,
      normalizedKey: key,
      firstYear: inceptionYear,
      lastYear: discontinuedYear,
    });
  }

  const result = { models, payloadHash };
  writeCache(makeSlugStr, result);
  return result;
}

// ── Standalone CLI ────────────────────────────────────────────────────────────

if (
  process.argv[1]?.endsWith('import-wikidata.ts') ||
  process.argv[1]?.endsWith('import-wikidata.js')
) {
  const makeArg = process.argv.find((a) => a.startsWith('--make='))?.split('=')[1] ?? 'BMW';
  const slugArg = makeArg.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  console.log(`\n🔍  Wikidata SPARQL — models for "${makeArg}"\n`);
  fetchWikidataModels(makeArg, slugArg).then(({ models, payloadHash }) => {
    console.log(`   hash: ${payloadHash}`);
    console.log(`   count: ${models.length}`);
    models.slice(0, 20).forEach((m) =>
      console.log(
        `   - ${m.name}  [${m.normalizedKey}]  ${m.firstYear ?? '?'}-${m.lastYear ?? '?'}`,
      ),
    );
    if (models.length > 20) console.log(`   ... and ${models.length - 20} more`);
  });
}
