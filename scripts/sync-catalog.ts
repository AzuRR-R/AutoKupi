#!/usr/bin/env tsx
/**
 * scripts/sync-catalog.ts
 *
 * Full catalog sync from NHTSA vPIC API → Supabase (car_makes + car_models).
 * Uses service role client directly — no HTTP server needed.
 *
 * SETUP
 *   Put NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 *   (project root). Then run:
 *
 *     npx tsx scripts/sync-catalog.ts --force
 *
 * CLI flags:
 *   --force              Skip the 1-hour cooldown check
 *   --batch-size=<n>     Makes per batch (default: 25)
 *
 * Source: NHTSA vPIC API — https://vpic.nhtsa.dot.gov/api/
 *
 * vPIC field reference:
 *   GetMakesForVehicleType/car  → { MakeId, MakeName }          (no underscores)
 *   GetModelsForMakeId/{id}     → { Make_ID, Make_Name,
 *                                   Model_ID, Model_Name }       (with underscores)
 *
 * WHY GetModelsForMakeId instead of GetModelsForMake:
 *   Make names with commas/dots/slashes cause vPIC to return HTML error pages
 *   when URL-encoded in the path. Numeric ID avoids all encoding issues.
 *
 * WHY deduplicate before upsert:
 *   vPIC occasionally returns duplicate model names for the same make.
 *   PostgreSQL raises "ON CONFLICT DO UPDATE command cannot affect row a second time"
 *   when a single upsert batch contains two rows with the same conflict key.
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1. ENV LOADING  (must run before any process.env reads)
// ─────────────────────────────────────────────────────────────────────────────
// Priority (first wins — system env is NEVER overridden):
//   1) system env (process.env already set)
//   2) .env.local
//   3) .env.<NODE_ENV>   (e.g. .env.development, .env.production)
//   4) .env
// ─────────────────────────────────────────────────────────────────────────────

import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { expand as dotenvExpand } from 'dotenv-expand';

/** Walk upward from startDir until a directory containing package.json is found. */
function findProjectRoot(startDir: string): string {
  let dir = startDir;
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error(
        'Could not find project root: no package.json found while walking up from ' + startDir,
      );
    }
    dir = parent;
  }
}

const __filename = fileURLToPath(import.meta.url);
const __scriptDir = path.dirname(__filename);
const PROJECT_ROOT = findProjectRoot(__scriptDir);

const nodeEnv = process.env.NODE_ENV ?? 'development';

// Files to attempt, in priority order (lower index = higher priority).
// dotenv.config({ override: false }) never overwrites already-set vars,
// so loading in this order gives system env the highest priority.
const ENV_FILES = [
  '.env.local',
  `.env.${nodeEnv}`,
  '.env',
];

const envAttempted: string[] = [];
const envLoaded: string[] = [];

for (const file of ENV_FILES) {
  const filePath = path.join(PROJECT_ROOT, file);
  envAttempted.push(file);
  if (fs.existsSync(filePath)) {
    // override: false → never overwrite vars already in process.env
    const parsed = dotenv.config({ path: filePath, override: false });
    // Expand ${VAR} references (dotenv-expand v12 API)
    dotenvExpand(parsed);
    envLoaded.push(file);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. IMPORTS (after env is loaded)
// ─────────────────────────────────────────────────────────────────────────────

import { createClient } from '@supabase/supabase-js';

// ─────────────────────────────────────────────────────────────────────────────
// 3. CONFIG & VALIDATION
// ─────────────────────────────────────────────────────────────────────────────

const VPIC_BASE = 'https://vpic.nhtsa.dot.gov/api/vehicles';
const THROTTLE_MS = 320;   // ~3 req/sec — do not remove
const MAX_RETRIES = 3;
const SYNCED_KEY = 'last_synced_at';

// ── Parse CLI args ────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const batchSize = parseInt(
  args.find((a) => a.startsWith('--batch-size='))?.split('=')[1] ?? '25',
  10,
);
const force = args.includes('--force');

// ── Validate env ──────────────────────────────────────────────────────────────

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

// Redacted debug summary — never print secrets
const urlHost = (() => {
  try {
    return supabaseUrl ? new URL(supabaseUrl).host : '(not set)';
  } catch {
    return '(invalid URL)';
  }
})();

console.log('🔧  Env loading summary:');
console.log(`   Project root  : ${PROJECT_ROOT}`);
console.log(`   NODE_ENV      : ${nodeEnv}`);
console.log(`   Files tried   : ${envAttempted.join(', ')}`);
console.log(`   Files loaded  : ${envLoaded.length > 0 ? envLoaded.join(', ') : '(none found)'}`);
console.log(`   Supabase host : ${urlHost}`);
console.log(`   Service key   : len=${serviceKey.length}\n`);

if (!supabaseUrl || supabaseUrl.includes('YOUR_REF') || supabaseUrl.trim() === '') {
  throw new Error(
    '\n❌  NEXT_PUBLIC_SUPABASE_URL is missing or invalid.\n' +
    `   Attempted env files: ${envAttempted.map((f) => path.join(PROJECT_ROOT, f)).join('\n     ')}\n` +
    '   → Add NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co to .env.local',
  );
}

if (!serviceKey || serviceKey.trim() === '') {
  throw new Error(
    '\n❌  SUPABASE_SERVICE_ROLE_KEY is missing.\n' +
    `   Attempted env files: ${envAttempted.map((f) => path.join(PROJECT_ROOT, f)).join('\n     ')}\n` +
    '   → Add SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key> to .env.local',
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. SUPABASE SERVICE CLIENT
// ─────────────────────────────────────────────────────────────────────────────

const svc = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** Normalize a name: trim + collapse internal whitespace. */
function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Convert a name to a URL-safe slug. */
function toSlug(name: string): string {
  return normalizeName(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Safe fetch helper — throws on HTTP errors or invalid JSON.
 * Retries on 429 / 5xx with exponential backoff.
 */
async function fetchJson(url: string, attempt = 1): Promise<Record<string, unknown>> {
  console.log(`   Fetching: ${url}`);

  let res: Response;
  try {
    res = await fetch(url);
  } catch (err) {
    if (attempt <= MAX_RETRIES) {
      const backoff = Math.pow(2, attempt) * 500;
      console.warn(`   Network error (attempt ${attempt}), retrying in ${backoff}ms...`);
      await sleep(backoff);
      return fetchJson(url, attempt + 1);
    }
    throw new Error(`Network error fetching ${url}: ${String(err)}`);
  }

  if (res.status === 429 || res.status >= 500) {
    if (attempt <= MAX_RETRIES) {
      const backoff = Math.pow(2, attempt) * 500;
      console.warn(`   HTTP ${res.status} (attempt ${attempt}), retrying in ${backoff}ms...`);
      await sleep(backoff);
      return fetchJson(url, attempt + 1);
    }
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} from vPIC: ${text.slice(0, 300)}`);
  }

  // Guard against HTML error pages (vPIC sometimes returns HTML for bad paths)
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('json')) {
    const text = await res.text();
    throw new Error(
      `Non-JSON content-type "${contentType}" from vPIC.\n` +
      `Body (first 200): ${text.slice(0, 200)}`,
    );
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new Error(`JSON parse error from vPIC for URL: ${url}`);
  }

  if (!json || typeof json !== 'object') {
    throw new Error(`Unexpected non-object JSON from vPIC for URL: ${url}`);
  }

  return json as Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. vPIC: MAKES
// ─────────────────────────────────────────────────────────────────────────────

interface VpicMakeForType {
  MakeId: number;
  MakeName: string;
  VehicleTypeId?: number;
  VehicleTypeName?: string;
}

/**
 * Fetch all car makes from GetMakesForVehicleType/car.
 * Returns deduplicated array of { makeId, name, slug }.
 */
async function fetchAllMakes(): Promise<Array<{ makeId: number; name: string; slug: string }>> {
  const url = `${VPIC_BASE}/GetMakesForVehicleType/car?format=json`;
  const data = await fetchJson(url);

  const results = (data['Results'] ?? data['results'] ?? []) as VpicMakeForType[];
  const count = data['Count'] ?? data['count'] ?? 0;

  console.log(`   vPIC Count: ${count}`);
  console.log(`   Results length: ${results.length}`);
  if (results.length > 0) {
    console.log(`   First make raw: ${JSON.stringify(results[0])}`);
  }

  if (results.length === 0) {
    throw new Error(
      `vPIC returned 0 makes. Verify endpoint or parsing.\n` +
      `Response keys: ${Object.keys(data).join(', ')}\n` +
      `Raw (first 500 chars): ${JSON.stringify(data).slice(0, 500)}`,
    );
  }

  // Deduplicate makes by normalized slug
  const seen = new Set<string>();
  const out: Array<{ makeId: number; name: string; slug: string }> = [];

  for (const m of results) {
    const rawName = m.MakeName ?? (m as unknown as Record<string, string>)['Make_Name'];
    if (!rawName?.trim()) continue;

    const name = normalizeName(rawName);
    const slug = toSlug(name);
    if (!slug || seen.has(slug)) continue;

    seen.add(slug);
    out.push({ makeId: m.MakeId, name, slug });
  }

  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. vPIC: MODELS
// ─────────────────────────────────────────────────────────────────────────────

interface VpicModel {
  Make_ID: number;
  Make_Name: string;
  Model_ID: number;
  Model_Name: string;
}

/**
 * Fetch models for a make using GetModelsForMakeId/{makeId}.
 *
 * Uses numeric ID instead of make name to avoid URL-encoding issues
 * with make names containing commas, dots, slashes, etc.
 *
 * Returns deduplicated array of { name, slug }.
 * Non-fatal: returns [] on any error so one bad make doesn't abort the sync.
 */
async function fetchModelsForMakeId(
  makeId: number,
  makeName: string,
): Promise<Array<{ name: string; slug: string }>> {
  const url = `${VPIC_BASE}/GetModelsForMakeId/${makeId}?format=json`;

  let data: Record<string, unknown>;
  try {
    data = await fetchJson(url);
  } catch (err) {
    console.warn(`   ⚠ Models fetch failed for "${makeName}" (id=${makeId}): ${String(err)}`);
    return [];
  }

  const results = (data['Results'] ?? data['results'] ?? []) as VpicModel[];

  if (results.length > 0) {
    console.log(`      First model raw: ${JSON.stringify(results[0])}`);
  }

  // Deduplicate by normalized slug — prevents "cannot affect row a second time"
  // PostgreSQL error when the same conflict key appears twice in one upsert batch.
  const seen = new Set<string>();
  const out: Array<{ name: string; slug: string }> = [];

  for (const m of results) {
    if (!m.Model_Name?.trim()) continue;

    const name = normalizeName(m.Model_Name);
    const slug = toSlug(name);
    if (!slug || seen.has(slug)) continue;

    seen.add(slug);
    out.push({ name, slug });
  }

  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. MAIN
// ─────────────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🚗  Car Catalog Sync — NHTSA vPIC');
  console.log(`   Supabase host : ${urlHost}`);
  console.log(`   batchSize     : ${batchSize}`);
  console.log(`   force         : ${force}\n`);

  const startTotal = Date.now();

  // ── Check last sync ────────────────────────────────────────────────────────
  if (!force) {
    const { data: meta } = await svc
      .from('catalog_meta')
      .select('value')
      .eq('key', SYNCED_KEY)
      .single();

    if (meta?.value) {
      const lastSync = new Date(meta.value).getTime();
      const oneHour = 60 * 60 * 1000;
      if (Date.now() - lastSync < oneHour) {
        console.log(`✅  Already synced at ${meta.value}. Use --force to re-sync.`);
        return;
      }
    }
  }

  // ── Fetch all makes ────────────────────────────────────────────────────────
  console.log('📡  Fetching makes from vPIC (GetMakesForVehicleType/car)...');
  const allMakes = await fetchAllMakes();
  console.log(`\n✓  Found ${allMakes.length} car makes`);
  console.log(`   First make: ${allMakes[0]?.name ?? '(none)'} (id=${allMakes[0]?.makeId})`);
  console.log(`   Last make : ${allMakes[allMakes.length - 1]?.name ?? '(none)'}\n`);

  let totalMakesUpserted = 0;
  let totalModelsUpserted = 0;
  let totalSkipped = 0;

  // ── Process in batches ─────────────────────────────────────────────────────
  for (let i = 0; i < allMakes.length; i += batchSize) {
    const batch = allMakes.slice(i, i + batchSize);
    const batchNum = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(allMakes.length / batchSize);

    process.stdout.write(
      `   Batch ${batchNum}/${totalBatches} ` +
      `(makes ${i + 1}–${Math.min(i + batchSize, allMakes.length)})... `,
    );

    let makesUpserted = 0;
    let modelsUpserted = 0;
    let skipped = 0;

    for (const make of batch) {
      // 1) Upsert make
      const { data: makeRow, error: makeErr } = await svc
        .from('car_makes')
        .upsert(
          { name: make.name, slug: make.slug, source: 'vpic' },
          { onConflict: 'name', ignoreDuplicates: false },
        )
        .select('id')
        .single();

      if (makeErr || !makeRow) {
        console.warn(`\n   ⚠ Make upsert failed for "${make.name}": ${makeErr?.message}`);
        skipped++;
        continue;
      }

      makesUpserted++;

      // 2) Throttle before model fetch (do not remove)
      await sleep(THROTTLE_MS);

      // 3) Fetch models using numeric MakeId (avoids encoding issues)
      const models = await fetchModelsForMakeId(make.makeId, make.name);
      if (models.length === 0) continue;

      // 4) Build model rows — already deduplicated by fetchModelsForMakeId
      const modelRows = models.map((m) => ({
        make_id: makeRow.id,
        name: m.name,
        slug: m.slug,
        source: 'vpic',
      }));

      // 5) Upsert in chunks of 100
      //    Each chunk is already deduplicated so no "cannot affect row a second time" error.
      const CHUNK = 100;
      for (let j = 0; j < modelRows.length; j += CHUNK) {
        const chunk = modelRows.slice(j, j + CHUNK);
        const { error: modErr } = await svc
          .from('car_models')
          .upsert(chunk, { onConflict: 'make_id,name', ignoreDuplicates: false });

        if (modErr) {
          console.warn(
            `\n   ⚠ Models upsert error for "${make.name}" (chunk ${j / CHUNK + 1}): ${modErr.message}`,
          );
          // Continue — don't abort entire sync for one make's model error
        } else {
          modelsUpserted += chunk.length;
        }
      }
    }

    totalMakesUpserted += makesUpserted;
    totalModelsUpserted += modelsUpserted;
    totalSkipped += skipped;

    console.log(`makes=${makesUpserted} models=${modelsUpserted} skipped=${skipped}`);
  }

  // ── Save last_synced_at ────────────────────────────────────────────────────
  await svc.from('catalog_meta').upsert(
    {
      key: SYNCED_KEY,
      value: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  );

  const totalMs = Date.now() - startTotal;

  console.log('\n✅  Sync complete!');
  console.log(`   Makes upserted : ${totalMakesUpserted}`);
  console.log(`   Models upserted: ${totalModelsUpserted}`);
  console.log(`   Skipped        : ${totalSkipped}`);
  console.log(`   Duration       : ${(totalMs / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error('\n❌  Sync failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
