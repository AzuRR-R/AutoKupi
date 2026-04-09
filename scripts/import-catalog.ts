#!/usr/bin/env tsx
/**
 * scripts/import-catalog.ts
 *
 * Full catalog import pipeline — models for all visible makes.
 *
 * Pipeline per make:
 *   1. NHTSA vPIC  → model names (no year data)
 *   2. CarQuery    → model names + year range (filtered 1981-2025)
 *   3. Wikidata    → model names + year range (best-effort fallback)
 *   Merge/dedupe by normalized key → canonical display name
 *
 * DB writes:
 *   - UPSERT car_model_groups (make_id, name, slug)
 *   - UPSERT car_models       (group_id, make_id, name="1981-2025", slug)
 *   - UPSERT catalog_model_sources (model_group_id, source, first_year, last_year, hash)
 *
 * Post-import:
 *   - Makes with 0 models from ALL sources → is_visible = false
 *   - Force-hide placeholders: "Drugi", "EOF"
 *
 * Usage:
 *   npx tsx scripts/import-catalog.ts
 *   npx tsx scripts/import-catalog.ts --concurrency=4
 *   npx tsx scripts/import-catalog.ts --make="BMW"                    # single make
 *   npx tsx scripts/import-catalog.ts --skip-wikidata
 *   npx tsx scripts/import-catalog.ts --skip-carquery
 *   npx tsx scripts/import-catalog.ts --dry-run                       # no DB writes
 *   npx tsx scripts/import-catalog.ts --carquery-cooldown-ms=1800000  # lockout duration (default 30 min)
 *   npx tsx scripts/import-catalog.ts --carquery-min-delay-ms=1200    # min delay between CQ requests
 *   npx tsx scripts/import-catalog.ts --no-carquery-stop-on-denied    # use timed lockout instead of permanent
 *
 * Test denied lockout:
 *   CARQUERY_FORCE_DENIED=1 npx tsx scripts/import-catalog.ts --concurrency=1 --skip-wikidata --dry-run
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
import { fetchVpicModels, normalizeModelName, modelSlug, type ModelEntry } from './import-vpic.js';
import { fetchCarQueryModels, configureCarQuery, isCarQueryLocked, getCarQueryStats } from './import-carquery.js';
import type { CarQueryStats } from './import-carquery.js';
import { fetchWikidataModels } from './import-wikidata.js';
import { ALLOWED_MAKES } from '../lib/catalog/allowlist.js';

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
const CONCURRENCY = parseInt(
  (args.find((a) => a.startsWith('--concurrency=')) ?? '--concurrency=4').split('=')[1],
  10,
);
const SINGLE_MAKE = args.find((a) => a.startsWith('--make='))?.split('=')[1];
const SKIP_WIKIDATA = args.includes('--skip-wikidata');
const SKIP_CARQUERY = args.includes('--skip-carquery');
const DRY_RUN = args.includes('--dry-run');
const RERUN_HIDDEN = args.includes('--rerun-hidden');

// ── CarQuery configuration ────────────────────────────────────────────────────
const CQ_COOLDOWN_MS = parseInt(
  (args.find((a) => a.startsWith('--carquery-cooldown-ms=')) ?? '--carquery-cooldown-ms=1800000').split('=')[1],
  10,
);
const CQ_MIN_DELAY_MS = parseInt(
  (args.find((a) => a.startsWith('--carquery-min-delay-ms=')) ?? '--carquery-min-delay-ms=1200').split('=')[1],
  10,
);
const CQ_STOP_ON_DENIED = !args.includes('--no-carquery-stop-on-denied');

if (!SKIP_CARQUERY) {
  configureCarQuery({
    cooldownMs: isNaN(CQ_COOLDOWN_MS) ? 1_800_000 : CQ_COOLDOWN_MS,
    minDelayMs: isNaN(CQ_MIN_DELAY_MS) ? 1_200 : CQ_MIN_DELAY_MS,
    stopOnDenied: CQ_STOP_ON_DENIED,
  });
}

// Makes that are always hidden regardless of model count
const FORCE_HIDE = new Set(['Drugi', 'EOF']);

// ── CarQuery lock log (log once per run, not per make) ────────────────────────
let _carqueryLockLoggedOnce = false;

console.log('\n🔗  Supabase:', new URL(SUPABASE_URL).hostname);
console.log('⚙️   concurrency=' + CONCURRENCY,
  '| skip-carquery=' + SKIP_CARQUERY,
  '| skip-wikidata=' + SKIP_WIKIDATA,
  '| dry-run=' + DRY_RUN,
  SINGLE_MAKE ? '| make=' + SINGLE_MAKE : '',
);
if (!SKIP_CARQUERY) {
  console.log(
    '⚙️   carquery-cooldown-ms=' + (isNaN(CQ_COOLDOWN_MS) ? 1_800_000 : CQ_COOLDOWN_MS),
    '| carquery-min-delay-ms=' + (isNaN(CQ_MIN_DELAY_MS) ? 1_200 : CQ_MIN_DELAY_MS),
    '| carquery-stop-on-denied=' + CQ_STOP_ON_DENIED,
  );
}
console.log();

const svc = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

// ─────────────────────────────────────────────────────────────────────────────
// 4. TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface DbMake {
  id: string;
  name: string;
  slug: string;
  source: string;
}

interface MergedModel {
  name: string;           // canonical display name (prefer CarQuery > Wikidata > vPIC)
  normalizedKey: string;
  slug: string;
  sources: {
    vpic?: { hash: string };
    carquery?: { hash: string; firstYear?: number; lastYear?: number };
    wikidata?: { hash: string; firstYear?: number; lastYear?: number };
  };
  firstYear?: number;     // best available
  lastYear?: number;      // best available
}

interface MakeReport {
  make: string;
  slug: string;
  ovdbCount: number;
  vpicCount: number;
  cqCount: number;
  wdCount: number;
  mergedCount: number;
  status: 'ok' | 'not_found' | 'force_hidden' | 'manual_no_models' | 'reactivated';
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. OPEN VEHICLE DB LOOKUP (primary source of truth)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Check if car_model_groups has rows for this make with source='open_vehicle_db'.
 * If yes, return them as ModelEntry[] so processMake can skip API calls.
 * Uses car_model_groups (model lines) as the primary OVDB source of truth.
 */
async function fetchOpenVehicleDbModels(
  makeId: string,
): Promise<{ models: ModelEntry[]; payloadHash: string }> {
  const { data, error } = await svc
    .from('car_model_groups')
    .select('name, slug, first_year, last_year')
    .eq('make_id', makeId)
    .eq('source', 'open_vehicle_db');

  if (error || !data || data.length === 0) return { models: [], payloadHash: '' };

  const models: ModelEntry[] = data.map((m) => ({
    name: m.name as string,
    normalizedKey: normalizeModelName(m.name as string),
    firstYear: (m.first_year as number | null) ?? undefined,
    lastYear: (m.last_year as number | null) ?? undefined,
  }));

  return { models, payloadHash: 'open_vehicle_db' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. MERGE LOGIC
// ─────────────────────────────────────────────────────────────────────────────

function mergeModels(
  vpic: { models: ModelEntry[]; payloadHash: string },
  cq: { models: ModelEntry[]; payloadHash: string },
  wd: { models: ModelEntry[]; payloadHash: string },
): MergedModel[] {
  const map = new Map<string, MergedModel>();

  // Helper: upsert into map
  function add(
    entry: ModelEntry,
    source: 'vpic' | 'carquery' | 'wikidata',
    hash: string,
  ): void {
    const key = entry.normalizedKey;
    if (!key) return;

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        name: entry.name,
        normalizedKey: key,
        slug: modelSlug(entry.name),
        sources: {},
        firstYear: entry.firstYear,
        lastYear: entry.lastYear,
      });
    }

    const m = map.get(key)!;

    // Prefer CarQuery name > Wikidata name > vPIC name (CarQuery has cleanest names)
    if (source === 'carquery') m.name = entry.name;
    else if (source === 'wikidata' && !m.sources.carquery) m.name = entry.name;

    // Update year range (take widest range across sources)
    if (entry.firstYear) {
      m.firstYear = m.firstYear ? Math.min(m.firstYear, entry.firstYear) : entry.firstYear;
    }
    if (entry.lastYear) {
      m.lastYear = m.lastYear ? Math.max(m.lastYear, entry.lastYear) : entry.lastYear;
    }

    // Record source
    if (source === 'vpic') m.sources.vpic = { hash };
    else if (source === 'carquery') m.sources.carquery = { hash, firstYear: entry.firstYear, lastYear: entry.lastYear };
    else if (source === 'wikidata') m.sources.wikidata = { hash, firstYear: entry.firstYear, lastYear: entry.lastYear };

    // Re-slug with final name
    m.slug = modelSlug(m.name);
  }

  // Add in priority order: vPIC first (broadest), then CarQuery (overwrites names), then Wikidata
  for (const e of vpic.models) add(e, 'vpic', vpic.payloadHash);
  for (const e of cq.models) add(e, 'carquery', cq.payloadHash);
  for (const e of wd.models) add(e, 'wikidata', wd.payloadHash);

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. DB WRITES
// ─────────────────────────────────────────────────────────────────────────────

async function upsertModelGroup(
  makeId: string,
  model: MergedModel,
): Promise<string | null> {
  const { data, error } = await svc
    .from('car_model_groups')
    .upsert(
      { make_id: makeId, name: model.name, slug: model.slug, is_active: true },
      { onConflict: 'make_id,name', ignoreDuplicates: false },
    )
    .select('id')
    .single();

  if (error) {
    console.error(`     [db] upsert model_group "${model.name}":`, error.message);
    return null;
  }
  return data?.id ?? null;
}

async function upsertGeneration(
  makeId: string,
  groupId: string,
): Promise<void> {
  // The car_models table has UNIQUE (make_id, name) — one generation row per make.
  // Use make_id,name as the conflict target to match the actual DB constraint.
  const { error } = await svc.from('car_models').upsert(
    {
      make_id: makeId,
      group_id: groupId,
      name: '1981-2025',
      slug: '1981-2025',
      source: 'import-catalog',
    },
    { onConflict: 'make_id,name', ignoreDuplicates: true },
  );

  if (error) {
    console.error(`     [db] upsert generation for group ${groupId}:`, error.message);
  }
}

async function upsertModelSource(
  groupId: string,
  source: 'vpic' | 'carquery' | 'wikidata' | 'open_vehicle_db',
  firstYear: number | undefined,
  lastYear: number | undefined,
  hash: string,
): Promise<void> {
  const { error } = await svc.from('catalog_model_sources').upsert(
    {
      model_group_id: groupId,
      source,
      first_year: firstYear ?? null,
      last_year: lastYear ?? null,
      raw_payload_hash: hash,
    },
    { onConflict: 'model_group_id,source', ignoreDuplicates: false },
  );

  if (error) {
    console.error(`     [db] upsert model_source ${source} for ${groupId}:`, error.message);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. PER-MAKE PROCESSOR
// ─────────────────────────────────────────────────────────────────────────────

async function processMake(make: DbMake): Promise<MakeReport> {
  const report: MakeReport = {
    make: make.name,
    slug: make.slug,
    ovdbCount: 0,
    vpicCount: 0,
    cqCount: 0,
    wdCount: 0,
    mergedCount: 0,
    status: 'ok',
  };

  // Force-hide placeholders — skip all sources, keep hidden
  if (FORCE_HIDE.has(make.name)) {
    if (!DRY_RUN) {
      await svc.from('car_makes').update({ is_visible: false }).eq('id', make.id);
    }
    report.status = 'force_hidden';
    return report;
  }

  // ── Open Vehicle DB check (primary source of truth) ────────────────────────
  // If car_models already has rows for this make from OVDB, use them directly
  // and skip vPIC / CarQuery / Wikidata API calls entirely.
  const ovdbResult = await fetchOpenVehicleDbModels(make.id);
  report.ovdbCount = ovdbResult.models.length;

  if (ovdbResult.models.length > 0) {
    // OVDB is primary — pass as vpic source through existing merge pipeline
    const merged = mergeModels(ovdbResult, { models: [], payloadHash: '' }, { models: [], payloadHash: '' });
    report.vpicCount = ovdbResult.models.length;
    report.mergedCount = merged.length;

    if (merged.length === 0) {
      report.status = make.source === 'manual' ? 'manual_no_models' : 'not_found';
      if (!DRY_RUN) await svc.from('car_makes').update({ is_visible: false }).eq('id', make.id);
      return report;
    }

    if (RERUN_HIDDEN) {
      report.status = 'reactivated';
      if (!DRY_RUN) await svc.from('car_makes').update({ is_visible: true }).eq('id', make.id);
    }

    if (!DRY_RUN) {
      for (const model of merged) {
        const groupId = await upsertModelGroup(make.id, model);
        if (!groupId) continue;
        await upsertGeneration(make.id, groupId);
        // Provenance: record as 'open_vehicle_db' source
        await upsertModelSource(groupId, 'open_vehicle_db', model.firstYear, model.lastYear, 'open_vehicle_db');
      }
    }

    return report;
  }

  // ── Fetch from all sources ──────────────────────────────────────────────────
  // Always try vPIC for all makes (including source='manual') — many manual makes
  // exist in NHTSA under a slightly different name and the alias map handles them.
  const vpicResult = await fetchVpicModels(make.name, make.slug);

  // ── CarQuery fetch (with lockout awareness) ─────────────────────────────
  let cqResult: { models: ModelEntry[]; payloadHash: string };
  if (SKIP_CARQUERY) {
    cqResult = { models: [], payloadHash: '' };
  } else if (isCarQueryLocked()) {
    // Lock was set by a previous make — log once and skip
    if (!_carqueryLockLoggedOnce) {
      console.log(
        '\n⚠️  [carquery] LOCKED — skipping CarQuery for remaining makes. ' +
        'vPIC + Wikidata only.\n',
      );
      _carqueryLockLoggedOnce = true;
    }
    cqResult = { models: [], payloadHash: '' };
  } else {
    cqResult = await fetchCarQueryModels(make.name, make.slug);
    // Check if this make just triggered the lock
    if (isCarQueryLocked() && !_carqueryLockLoggedOnce) {
      _carqueryLockLoggedOnce = true;
      // The lock warning is already printed by _lockCarQuery() inside fetchCarQueryModels
    }
  }

  // Note: when CarQuery is locked, Wikidata automatically becomes the primary year-range
  // source via the merge logic (CarQuery returns empty, Wikidata fills the gap).
  const wdResult = SKIP_WIKIDATA
    ? { models: [], payloadHash: '' }
    : await fetchWikidataModels(make.name, make.slug);

  report.vpicCount = vpicResult.models.length;
  report.cqCount = cqResult.models.length;
  report.wdCount = wdResult.models.length;

  // ── Merge ───────────────────────────────────────────────────────────────────
  const merged = mergeModels(vpicResult, cqResult, wdResult);
  report.mergedCount = merged.length;

  // ── No models from any source ───────────────────────────────────────────────
  if (merged.length === 0) {
    report.status = make.source === 'manual' ? 'manual_no_models' : 'not_found';
    if (!DRY_RUN) {
      await svc.from('car_makes').update({ is_visible: false }).eq('id', make.id);
    }
    return report;
  }

  // ── Models found — re-enable if running --rerun-hidden ──────────────────────
  if (RERUN_HIDDEN) {
    report.status = 'reactivated';
    if (!DRY_RUN) {
      await svc.from('car_makes').update({ is_visible: true }).eq('id', make.id);
    }
  }

  // ── DB writes ───────────────────────────────────────────────────────────────
  if (!DRY_RUN) {
    for (const model of merged) {
      const groupId = await upsertModelGroup(make.id, model);
      if (!groupId) continue;

      await upsertGeneration(make.id, groupId);

      // Save provenance per source
      if (model.sources.vpic) {
        await upsertModelSource(groupId, 'vpic', undefined, undefined, model.sources.vpic.hash);
      }
      if (model.sources.carquery) {
        await upsertModelSource(
          groupId, 'carquery',
          model.sources.carquery.firstYear,
          model.sources.carquery.lastYear,
          model.sources.carquery.hash,
        );
      }
      if (model.sources.wikidata) {
        await upsertModelSource(
          groupId, 'wikidata',
          model.sources.wikidata.firstYear,
          model.sources.wikidata.lastYear,
          model.sources.wikidata.hash,
        );
      }
    }
  }

  return report;
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. CONCURRENCY POOL
// ─────────────────────────────────────────────────────────────────────────────

async function runPool<T>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<void>,
): Promise<void> {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (queue.length > 0) {
      const item = queue.shift()!;
      await fn(item);
    }
  });
  await Promise.all(workers);
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. MAIN
// ─────────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const t0 = Date.now();

  // ── Load makes ──────────────────────────────────────────────────────────────
  let makesQuery = svc
    .from('car_makes')
    .select('id, name, slug, source')
    .order('name');

  if (RERUN_HIDDEN) {
    // Rerun mode: process only allowlist makes that are currently hidden.
    // Filter by name IN ALLOWED_MAKES to avoid processing non-allowlist NHTSA makes.
    // is_visible=false means the import script found 0 models for them previously.
    makesQuery = makesQuery
      .eq('is_visible', false)
      .in('name', [...ALLOWED_MAKES]);
    console.log('🔄  Mode: --rerun-hidden (processing allowlist makes with is_visible=false)\n');
  } else {
    makesQuery = makesQuery.eq('is_visible', true);
  }

  if (SINGLE_MAKE) {
    makesQuery = makesQuery.ilike('name', SINGLE_MAKE);
  }

  const { data: makes, error: makesErr } = await makesQuery;
  if (makesErr || !makes) {
    console.error('❌  Failed to load makes:', makesErr?.message);
    process.exit(1);
  }

  console.log(`📋  ${makes.length} visible make(s) to process\n`);

  if (makes.length === 0) {
    console.log('   Nothing to do.');
    return;
  }

  // ── Process makes ───────────────────────────────────────────────────────────
  const reports: MakeReport[] = [];
  let processed = 0;

  await runPool(makes as DbMake[], CONCURRENCY, async (make) => {
    process.stdout.write(`   [${++processed}/${makes.length}] ${make.name} ... `);
    const report = await processMake(make);
    reports.push(report);

    const statusIcon =
      report.status === 'ok' ? '✓' :
      report.status === 'force_hidden' ? '⊘' :
      report.status === 'not_found' ? '✗' : '~';

    const ovdbTag = report.ovdbCount > 0 ? ` ovdb=${report.ovdbCount}` : '';
    console.log(
      `${statusIcon}${ovdbTag}  vpic=${report.vpicCount} cq=${report.cqCount} wd=${report.wdCount} → ${report.mergedCount} models`,
    );
  });

  // ── Summary ─────────────────────────────────────────────────────────────────
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

  const ok = reports.filter((r) => r.status === 'ok');
  const reactivated = reports.filter((r) => r.status === 'reactivated');
  const notFound = reports.filter((r) => r.status === 'not_found');
  const forceHidden = reports.filter((r) => r.status === 'force_hidden');
  const manualNoModels = reports.filter((r) => r.status === 'manual_no_models');

  const withModels = [...ok, ...reactivated];
  const totalModels = reports.reduce((s, r) => s + r.mergedCount, 0);
  const avgModels = withModels.length > 0 ? (totalModels / withModels.length).toFixed(1) : '0';

  console.log('\n' + '─'.repeat(60));
  console.log('✅  Import complete!');
  console.log(`   Makes processed       : ${makes.length}`);
  console.log(`   Makes with models     : ${withModels.length}`);
  if (RERUN_HIDDEN) {
    console.log(`   Re-enabled (was hidden): ${reactivated.length}`);
    console.log(`   Still no models       : ${notFound.length + manualNoModels.length}`);
  } else {
    console.log(`   Makes not found       : ${notFound.length}`);
    console.log(`   Force-hidden          : ${forceHidden.length}`);
    console.log(`   Manual (no models)    : ${manualNoModels.length}`);
  }
  const ovdbMakes = reports.filter((r) => r.ovdbCount > 0).length;
  if (ovdbMakes > 0) {
    console.log(`   OVDB-sourced makes    : ${ovdbMakes} (skipped API calls)`);
  }
  console.log(`   Total model groups    : ${totalModels}`);
  console.log(`   Avg models/make       : ${avgModels}`);
  console.log(`   Time elapsed          : ${elapsed}s`);
  if (DRY_RUN) console.log('   ⚠️  DRY RUN — no DB writes performed');
  console.log('─'.repeat(60));

  // ── CarQuery lockout stats ───────────────────────────────────────────────────
  if (!SKIP_CARQUERY) {
    const cqStats: CarQueryStats = getCarQueryStats();
    if (cqStats.deniedCount > 0) {
      console.log('\n🔒  CarQuery lockout:');
      console.log(`   carqueryDeniedCount     : ${cqStats.deniedCount}`);
      console.log(`   carqueryLockedAtMake    : "${cqStats.lockedAtMake ?? 'n/a'}"`);
      const lockedUntilStr = cqStats.lockedUntil >= Number.MAX_SAFE_INTEGER
        ? 'permanent (entire run)'
        : new Date(cqStats.lockedUntil).toISOString();
      console.log(`   carqueryLockedUntil     : ${lockedUntilStr}`);
      console.log(`   carquerySkippedDueLock  : ${cqStats.skippedDueToLockCount}`);
    }
  }

  if (RERUN_HIDDEN && reactivated.length > 0) {
    console.log('\n✅  Re-enabled makes (previously hidden, now have models):');
    for (const r of reactivated) {
      console.log(`   + "${r.make}" (${r.slug}) — ${r.mergedCount} models`);
    }
  }

  if (notFound.length > 0) {
    console.log('\n⚠️  Makes with 0 models (set is_visible=false):');
    for (const r of notFound) console.log(`   - "${r.make}" (${r.slug})`);
  }

  if (manualNoModels.length > 0) {
    console.log('\n⚠️  Manual makes with 0 models (set is_visible=false):');
    for (const r of manualNoModels) console.log(`   - "${r.make}" (${r.slug})`);
  }

  if (forceHidden.length > 0) {
    console.log('\n⊘  Force-hidden placeholders:');
    for (const r of forceHidden) console.log(`   - "${r.make}"`);
  }

  // ── Top 10 makes by model count ─────────────────────────────────────────────
  const top10 = [...withModels].sort((a, b) => b.mergedCount - a.mergedCount).slice(0, 10);
  if (top10.length > 0) {
    console.log('\n📊  Top 10 makes by model count:');
    for (const r of top10) {
      console.log(`   ${r.make.padEnd(20)} ${String(r.mergedCount).padStart(4)} models`);
    }
  }

  console.log();
}

main().catch((err) => {
  console.error('❌  Fatal:', err);
  process.exit(1);
});
