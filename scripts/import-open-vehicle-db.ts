#!/usr/bin/env tsx
/**
 * scripts/import-open-vehicle-db.ts
 *
 * Imports Open Vehicle DB CSV data into existing catalog tables:
 *
 *   car_makes          ← open-vehicle-db-prepared/makes.csv
 *   car_model_groups   ← open-vehicle-db-prepared/models.csv  (model lines / series)
 *   car_models         ← generation rows auto-created per group (name='YYYY-YYYY')
 *   car_model_variants ← open-vehicle-db-prepared/styles.csv  (trims / styles)
 *
 * All rows are tagged source='open_vehicle_db'.
 * Upserts are idempotent — safe to re-run.
 *
 * Prerequisites (run in Supabase SQL editor in order):
 *   db/migrations/015_open_vehicle_db_columns.sql
 *   db/migrations/016_ovdb_schema.sql
 *
 * Usage:
 *   npx tsx scripts/import-open-vehicle-db.ts                  # full import
 *   npx tsx scripts/import-open-vehicle-db.ts --dry-run        # no DB writes
 *   npx tsx scripts/import-open-vehicle-db.ts --truncate       # delete OVDB rows first, then import
 *   npx tsx scripts/import-open-vehicle-db.ts --only-makes
 *   npx tsx scripts/import-open-vehicle-db.ts --only-models    # model groups + generation rows
 *   npx tsx scripts/import-open-vehicle-db.ts --only-variants
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1. ENV LOADING
// ─────────────────────────────────────────────────────────────────────────────

import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { expand as dotenvExpand } from 'dotenv-expand';

function findProjectRoot(startDir: string): string {
  let dir = startDir;
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error('Could not find project root');
    dir = parent;
  }
}

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = findProjectRoot(path.dirname(__filename));

for (const file of ['.env.local', '.env.' + (process.env.NODE_ENV ?? 'development'), '.env']) {
  const p = path.join(PROJECT_ROOT, file);
  if (fs.existsSync(p)) dotenvExpand(dotenv.config({ path: p, override: false }));
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. IMPORTS
// ─────────────────────────────────────────────────────────────────────────────

import { createClient } from '@supabase/supabase-js';
import Papa from 'papaparse';
import pLimit from 'p-limit';

// ─────────────────────────────────────────────────────────────────────────────
// 3. CONFIG
// ─────────────────────────────────────────────────────────────────────────────

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌  Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const args = process.argv.slice(2);
const DRY_RUN       = args.includes('--dry-run');
const TRUNCATE      = args.includes('--truncate');
const ONLY_MAKES    = args.includes('--only-makes');
const ONLY_MODELS   = args.includes('--only-models');
const ONLY_VARIANTS = args.includes('--only-variants');

// If none of the --only-* flags are set, run all three stages
const RUN_MAKES    = ONLY_MAKES    || (!ONLY_MODELS && !ONLY_VARIANTS);
const RUN_MODELS   = ONLY_MODELS   || (!ONLY_MAKES  && !ONLY_VARIANTS);
const RUN_VARIANTS = ONLY_VARIANTS || (!ONLY_MAKES  && !ONLY_MODELS);

const DATA_DIR   = path.join(PROJECT_ROOT, 'open-vehicle-db-prepared');
const BATCH_SIZE = 200;
const CONCURRENCY = 5;
const SOURCE = 'open_vehicle_db' as const;

const svc = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

// ─────────────────────────────────────────────────────────────────────────────
// 4. CSV ROW TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface MakeCsvRow {
  make_id: string;
  make_name: string;
  make_slug: string;
  first_year: string;
  last_year: string;
}

interface ModelCsvRow {
  make_slug: string;
  make_name: string;
  model_id: string;
  model_name: string;
  vehicle_type: string;
  first_year: string;
  last_year: string;
  years_list: string;
}

interface StyleCsvRow {
  make_slug: string;
  model_name: string;
  style_name: string;
  first_year: string;
  last_year: string;
  years_list: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. UTILITIES
// ─────────────────────────────────────────────────────────────────────────────

/** Normalize to URL-safe hyphen slug. Converts underscores/spaces → hyphens. */
function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Title-case a make name.
 * Keeps 2-3 char all-caps words as acronyms (BMW, VW, MG, GMC).
 * Longer words are title-cased (Alfa, Audi, Ford, Fiat, etc.).
 */
function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .map((word) => {
      if (/^[A-Z]{2,3}$/.test(word)) return word; // BMW, VW, MG, GMC
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/** Parse CSV file with papaparse. Returns typed rows. */
function parseCsv<T>(filePath: string): T[] {
  const content = fs.readFileSync(filePath, 'utf8');
  const result = Papa.parse<T>(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h: string) => h.trim(),
    transform: (v: string) => v.trim(),
  });
  if (result.errors.length > 0) {
    console.warn(`   ⚠️  CSV parse warnings in ${path.basename(filePath)}:`);
    result.errors.slice(0, 3).forEach((e) => console.warn(`      ${e.message} (row ${e.row})`));
  }
  return result.data;
}

/** Split array into chunks of at most `size` elements. */
function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** Parse year string → integer, null if invalid. */
function parseYear(s: string): number | null {
  const n = parseInt(s, 10);
  return isNaN(n) || n < 1900 || n > 2100 ? null : n;
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. TRUNCATE
// ─────────────────────────────────────────────────────────────────────────────

async function truncateOvdb(): Promise<void> {
  console.log('🗑️   Truncating existing open_vehicle_db rows...');

  // FK-safe order: variants → groups (cascades to car_models generation rows) → makes
  const { error: e1 } = await svc
    .from('car_model_variants')
    .delete()
    .eq('source', SOURCE);
  if (e1) console.error('   [error] delete variants:', e1.message);
  else console.log('   ✓ car_model_variants cleared');

  // Deleting car_model_groups cascades to car_models (group_id FK ON DELETE CASCADE)
  const { error: e2 } = await svc
    .from('car_model_groups')
    .delete()
    .eq('source', SOURCE);
  if (e2) console.error('   [error] delete model groups:', e2.message);
  else console.log('   ✓ car_model_groups cleared (+ cascaded car_models generation rows)');

  const { error: e3 } = await svc
    .from('car_makes')
    .delete()
    .eq('source', SOURCE);
  if (e3) console.error('   [error] delete makes:', e3.message);
  else console.log('   ✓ car_makes cleared');

  console.log();
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. IMPORT MAKES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Upsert makes from makes.csv into car_makes.
 * Returns Map<csvSlug (underscore format), dbMakeId>.
 */
async function importMakes(rows: MakeCsvRow[]): Promise<{
  makeMap: Map<string, string>;
  inserted: number;
  skipped: number;
}> {
  console.log(`📦  Importing ${rows.length} makes...`);

  if (DRY_RUN) {
    rows.forEach((r) => console.log(`   [dry-run] make: ${titleCase(r.make_name)} (${slugify(r.make_slug)})`));
    return { makeMap: new Map(), inserted: 0, skipped: 0 };
  }

  // Fetch existing makes by slug to preserve existing display names
  const { data: existingMakes, error: fetchErr } = await svc
    .from('car_makes')
    .select('id, name, slug');
  if (fetchErr) throw new Error(`Failed to fetch existing makes: ${fetchErr.message}`);

  const existingBySlug = new Map<string, { id: string; name: string }>();
  for (const m of existingMakes ?? []) existingBySlug.set(m.slug, { id: m.id, name: m.name });

  const toUpsert = rows.map((row) => {
    const slug = slugify(row.make_slug);
    const existing = existingBySlug.get(slug);
    const name = existing ? existing.name : titleCase(row.make_name);
    return {
      name,
      slug,
      source: SOURCE,
      is_visible: true,
      first_year: parseYear(row.first_year),
      last_year: parseYear(row.last_year),
    };
  });

  const limit = pLimit(CONCURRENCY);
  let upsertedCount = 0;

  await Promise.all(
    chunk(toUpsert, BATCH_SIZE).map((ch) =>
      limit(async () => {
        const { data, error } = await svc
          .from('car_makes')
          .upsert(ch, { onConflict: 'slug', ignoreDuplicates: false })
          .select('id, slug');
        if (error) { console.error('   [error] upsert makes batch:', error.message); return; }
        upsertedCount += (data ?? []).length;
      }),
    ),
  );

  // Fetch IDs for all upserted slugs
  const { data: fetchedMakes, error: fetchErr2 } = await svc
    .from('car_makes')
    .select('id, slug')
    .in('slug', toUpsert.map((r) => r.slug));
  if (fetchErr2) throw new Error(`Failed to fetch upserted makes: ${fetchErr2.message}`);

  const dbSlugToId = new Map<string, string>();
  for (const m of fetchedMakes ?? []) dbSlugToId.set(m.slug, m.id);

  const makeMap = new Map<string, string>();
  for (const row of rows) {
    const id = dbSlugToId.get(slugify(row.make_slug));
    if (id) makeMap.set(row.make_slug, id);
  }

  const newCount = toUpsert.filter((r) => !existingBySlug.has(r.slug)).length;
  const skipped = rows.length - makeMap.size;
  console.log(`   ✓ ${upsertedCount} upserted (${newCount} new, ${rows.length - newCount} updated)`);
  if (skipped > 0) console.warn(`   ⚠️  ${skipped} makes could not be mapped after upsert`);

  return { makeMap, inserted: newCount, skipped };
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. IMPORT MODEL GROUPS + GENERATION ROWS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Upsert model lines from models.csv into car_model_groups.
 * Also creates/updates one generation row in car_models per group.
 * Returns Map<"csvMakeSlug|modelName", groupId>.
 */
async function importModels(
  rows: ModelCsvRow[],
  makeMap: Map<string, string>,
): Promise<{
  groupMap: Map<string, string>;
  inserted: number;
  skipped: number;
}> {
  console.log(`📦  Importing ${rows.length} model groups...`);

  if (DRY_RUN) {
    console.log(`   [dry-run] would upsert ${rows.length} model groups + generation rows`);
    return { groupMap: new Map(), inserted: rows.length, skipped: 0 };
  }

  type GroupRow = {
    make_id: string;
    name: string;
    slug: string;
    source: string;
    first_year: number | null;
    last_year: number | null;
    _csvMakeSlug: string;
  };

  let skippedNoMake = 0;
  const toUpsert: GroupRow[] = [];

  for (const row of rows) {
    const makeId = makeMap.get(row.make_slug);
    if (!makeId) { skippedNoMake++; continue; }
    toUpsert.push({
      make_id: makeId,
      name: row.model_name,
      slug: slugify(row.model_name),
      source: SOURCE,
      first_year: parseYear(row.first_year),
      last_year: parseYear(row.last_year),
      _csvMakeSlug: row.make_slug,
    });
  }

  if (skippedNoMake > 0) console.warn(`   ⚠️  ${skippedNoMake} model groups skipped (make not found)`);

  // Strip temp field before upsert
  const dbGroupRows = toUpsert.map(({ _csvMakeSlug: _unused, ...rest }) => rest);

  const limit = pLimit(CONCURRENCY);
  let upsertedGroupCount = 0;

  await Promise.all(
    chunk(dbGroupRows, BATCH_SIZE).map((ch) =>
      limit(async () => {
        const { data, error } = await svc
          .from('car_model_groups')
          .upsert(ch, { onConflict: 'make_id,name', ignoreDuplicates: false })
          .select('id');
        if (error) { console.error('   [error] upsert model_groups batch:', error.message); return; }
        upsertedGroupCount += (data ?? []).length;
      }),
    ),
  );

  // Fetch group IDs back — paginate to bypass PostgREST max-rows (default 1000)
  const makeIds = [...new Set(dbGroupRows.map((r) => r.make_id))];
  const dbGroupLookup = new Map<string, string>();
  {
    const PAGE = 1000;
    let offset = 0;
    for (;;) {
      const { data: page, error: pageErr } = await svc
        .from('car_model_groups')
        .select('id, make_id, name')
        .in('make_id', makeIds)
        .range(offset, offset + PAGE - 1);
      if (pageErr) throw new Error(`Failed to fetch groups (offset ${offset}): ${pageErr.message}`);
      for (const g of page ?? []) dbGroupLookup.set(`${g.make_id}|${g.name}`, g.id);
      if (!page || page.length < PAGE) break;
      offset += PAGE;
    }
  }

  // Build groupMap: csvMakeSlug+"|"+modelName → groupId
  const groupMap = new Map<string, string>();
  for (const row of toUpsert) {
    const groupId = dbGroupLookup.get(`${row.make_id}|${row.name}`);
    if (groupId) groupMap.set(`${row._csvMakeSlug}|${row.name}`, groupId);
  }

  console.log(`   ✓ ${upsertedGroupCount} model groups upserted | ${groupMap.size} mapped | ${skippedNoMake} skipped`);
  // Note: generation rows in car_models are NOT created here.
  // import-catalog.ts creates them per-group when it runs the full pipeline.

  return { groupMap, inserted: upsertedGroupCount, skipped: skippedNoMake };
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. IMPORT VARIANTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Upsert styles from styles.csv into car_model_variants.
 * Links variants to car_model_groups via group_id.
 */
async function importVariants(
  rows: StyleCsvRow[],
  makeMap: Map<string, string>,
  groupMap: Map<string, string>,
): Promise<{ inserted: number; skipped: number }> {
  console.log(`📦  Importing ${rows.length} variants...`);

  if (DRY_RUN) {
    console.log(`   [dry-run] would upsert ${rows.length} variants`);
    return { inserted: rows.length, skipped: 0 };
  }

  let skippedNoGroup = 0;

  type VariantRow = {
    make_id: string;
    group_id: string;
    name: string;
    slug: string;
    source: string;
    status: string;
    first_year: number | null;
    last_year: number | null;
  };

  const toUpsert: VariantRow[] = [];

  for (const row of rows) {
    const makeId  = makeMap.get(row.make_slug);
    const groupId = groupMap.get(`${row.make_slug}|${row.model_name}`);

    if (!makeId || !groupId) {
      skippedNoGroup++;
      continue;
    }

    toUpsert.push({
      make_id: makeId,
      group_id: groupId,
      name: row.style_name,
      slug: slugify(row.style_name),
      source: SOURCE,
      status: 'approved',
      first_year: parseYear(row.first_year),
      last_year: parseYear(row.last_year),
    });
  }

  if (skippedNoGroup > 0) console.warn(`   ⚠️  ${skippedNoGroup} variants skipped (make or group not found)`);

  const limit = pLimit(CONCURRENCY);
  let upsertedCount = 0;

  await Promise.all(
    chunk(toUpsert, BATCH_SIZE).map((ch) =>
      limit(async () => {
        const { data, error } = await svc
          .from('car_model_variants')
          .upsert(ch, { onConflict: 'make_id,name', ignoreDuplicates: false })
          .select('id');
        if (error) { console.error('   [error] upsert variants batch:', error.message); return; }
        upsertedCount += (data ?? []).length;
      }),
    ),
  );

  console.log(`   ✓ ${upsertedCount} upserted | ${skippedNoGroup} skipped (no make/group)`);
  return { inserted: upsertedCount, skipped: skippedNoGroup };
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. MAIN
// ─────────────────────────────────────────────────────────────────────────────

async function run(): Promise<void> {
  const t0 = Date.now();

  console.log('\n🚗  Open Vehicle DB Importer');
  console.log('─'.repeat(50));
  console.log(`   data dir  : ${DATA_DIR}`);
  console.log(`   dry-run   : ${DRY_RUN}`);
  console.log(`   truncate  : ${TRUNCATE}`);
  console.log(`   stages    : makes=${RUN_MAKES} models=${RUN_MODELS} variants=${RUN_VARIANTS}`);
  console.log('─'.repeat(50));
  console.log();

  if (!fs.existsSync(DATA_DIR)) {
    console.error(`❌  Data directory not found: ${DATA_DIR}`);
    process.exit(1);
  }

  if (TRUNCATE && !DRY_RUN) await truncateOvdb();

  // ── Parse CSVs ──────────────────────────────────────────────────────────────
  const makesPath  = path.join(DATA_DIR, 'makes.csv');
  const modelsPath = path.join(DATA_DIR, 'models.csv');
  const stylesPath = path.join(DATA_DIR, 'styles.csv');

  const makeRows  = RUN_MAKES    ? parseCsv<MakeCsvRow>(makesPath)   : [];
  const modelRows = RUN_MODELS   ? parseCsv<ModelCsvRow>(modelsPath) : [];
  const styleRows = RUN_VARIANTS ? parseCsv<StyleCsvRow>(stylesPath) : [];

  console.log(`📄  CSV rows: ${makeRows.length} makes, ${modelRows.length} models, ${styleRows.length} styles\n`);

  let makesInserted    = 0;
  let modelsInserted   = 0;
  let variantsInserted = 0;
  let skippedDuplicates = 0;

  // ── Stage 1: Makes ──────────────────────────────────────────────────────────
  let makeMap = new Map<string, string>();

  if (RUN_MAKES) {
    const result = await importMakes(makeRows);
    makeMap = result.makeMap;
    makesInserted = result.inserted;
    skippedDuplicates += result.skipped;
    console.log();
  } else if (RUN_MODELS || RUN_VARIANTS) {
    console.log('📋  Loading existing makes from DB...');
    const { data: existingMakes } = await svc.from('car_makes').select('id, slug');
    const dbSlugToId = new Map<string, string>();
    for (const m of existingMakes ?? []) dbSlugToId.set(m.slug, m.id);
    const allMakeRows = parseCsv<MakeCsvRow>(makesPath);
    for (const row of allMakeRows) {
      const id = dbSlugToId.get(slugify(row.make_slug));
      if (id) makeMap.set(row.make_slug, id);
    }
    console.log(`   ✓ ${makeMap.size} makes loaded\n`);
  }

  // ── Stage 2: Model groups + generation rows ─────────────────────────────────
  let groupMap = new Map<string, string>();

  if (RUN_MODELS) {
    const result = await importModels(modelRows, makeMap);
    groupMap = result.groupMap;
    modelsInserted = result.inserted;
    skippedDuplicates += result.skipped;
    console.log();
  } else if (RUN_VARIANTS) {
    console.log('📋  Loading existing model groups from DB...');
    const makeIds = [...makeMap.values()];
    if (makeIds.length > 0) {
      // Paginate to bypass PostgREST max-rows (default 1000)
      const dbGroupLookup = new Map<string, string>();
      {
        const PAGE = 1000;
        let offset = 0;
        for (;;) {
          const { data: page } = await svc
            .from('car_model_groups')
            .select('id, make_id, name')
            .in('make_id', makeIds)
            .range(offset, offset + PAGE - 1);
          for (const g of page ?? []) dbGroupLookup.set(`${g.make_id}|${g.name}`, g.id);
          if (!page || page.length < PAGE) break;
          offset += PAGE;
        }
      }

      const allModelRows = parseCsv<ModelCsvRow>(modelsPath);
      for (const row of allModelRows) {
        const makeId = makeMap.get(row.make_slug);
        if (!makeId) continue;
        const groupId = dbGroupLookup.get(`${makeId}|${row.model_name}`);
        if (groupId) groupMap.set(`${row.make_slug}|${row.model_name}`, groupId);
      }
    }
    console.log(`   ✓ ${groupMap.size} model groups loaded\n`);
  }

  // ── Stage 3: Variants ───────────────────────────────────────────────────────
  if (RUN_VARIANTS) {
    const result = await importVariants(styleRows, makeMap, groupMap);
    variantsInserted = result.inserted;
    skippedDuplicates += result.skipped;
    console.log();
  }

  // ── Summary ─────────────────────────────────────────────────────────────────
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

  console.log('─'.repeat(50));
  console.log('✅  Import complete!');
  console.log(`   makesInserted    : ${makesInserted}`);
  console.log(`   modelsInserted   : ${modelsInserted}  (model groups in car_model_groups)`);
  console.log(`   variantsInserted : ${variantsInserted}`);
  console.log(`   skippedDuplicates: ${skippedDuplicates}`);
  console.log(`   timeElapsed      : ${elapsed}s`);
  if (DRY_RUN) console.log('   ⚠️  DRY RUN — no DB writes performed');
  console.log('─'.repeat(50));
  console.log();
}

run().catch((err) => {
  console.error('❌  Fatal:', err);
  process.exit(1);
});
