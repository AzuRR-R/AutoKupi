#!/usr/bin/env tsx
/**
 * scripts/nhtsa-full-import.ts
 *
 * Two-phase NHTSA vPIC import with fallback.
 *
 * Phase 1 — GetMakesForVehicleType/car (~1,200 entries, clean names like
 *   "BMW", "TOYOTA", "MERCEDES-BENZ"). Upserts all, sets is_visible for
 *   allowlist matches.
 *
 * Phase 2 — Fallback: getallmakes (~12,000 entries)
 *   For allowlist entries still unmatched after Phase 1 (Citroen, Skoda,
 *   Seat, Cupra, Dacia, Land Rover, DS, Jeep…), searches the full NHTSA
 *   list and upserts with canonical display names.
 *
 * Phase 3 — Models
 *   Fetches models for every is_visible=true make via GetModelsForMakeId/{id}.
 *
 * Usage:
 *   npx tsx scripts/nhtsa-full-import.ts
 *   npx tsx scripts/nhtsa-full-import.ts --concurrency=10
 *   npx tsx scripts/nhtsa-full-import.ts --skip-models
 *   npx tsx scripts/nhtsa-full-import.ts --skip-fallback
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
import {
  normalizeMakeName,
  makeSlug,
  isAllowedMake,
  getCanonicalName,
  ALLOWED_MAKES,
} from '../lib/catalog/allowlist.js';

// ─────────────────────────────────────────────────────────────────────────────
// 3. CONFIG
// ─────────────────────────────────────────────────────────────────────────────

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

console.log('\n🔗  Supabase: ' + new URL(SUPABASE_URL).hostname);
console.log('🔑  Key: ' + SERVICE_ROLE_KEY.length + ' chars');

const args = process.argv.slice(2);
const CONCURRENCY = parseInt(
  (args.find((a) => a.startsWith('--concurrency=')) ?? '--concurrency=8').split('=')[1],
  10,
);
const SKIP_MODELS = args.includes('--skip-models');
const SKIP_FALLBACK = args.includes('--skip-fallback');

console.log('⚙️   concurrency=' + CONCURRENCY + '  skip-models=' + SKIP_MODELS + '  skip-fallback=' + SKIP_FALLBACK + '\n');

const svc = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

// ─────────────────────────────────────────────────────────────────────────────
// 4. NHTSA TYPES
// ─────────────────────────────────────────────────────────────────────────────

/** GetMakesForVehicleType/car — camelCase fields */
interface NhtsaCarMake {
  MakeId: number;
  MakeName: string;
}

/** getallmakes — underscore fields */
interface NhtsaAllMake {
  Make_ID: number;
  Make_Name: string;
}

/** GetModelsForMakeId/{id} — underscore fields */
interface NhtsaModel {
  Make_ID: number;
  Make_Name: string;
  Model_ID: number;
  Model_Name: string;
}

interface NhtsaResponse<T> {
  Count: number;
  Message: string;
  Results: T[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

async function fetchWithRetry(url: string, maxRetries = 4): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 30_000);
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 500;
        console.warn('   Retry ' + (attempt + 1) + '/' + maxRetries + ' in ' + delay + 'ms');
        await sleep(delay);
      }
    }
  }
  throw lastError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  fn: (item: T, i: number) => Promise<void>,
): Promise<void> {
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const i = cursor++;
      await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length || 1) }, worker));
}

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 2 MATCHING — scoring-based, avoids wrong matches
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Tokens that, when they make up the ENTIRE candidate name, indicate a bad
 * match (e.g. NHTSA "LAND" should never match allowlist "Land Rover").
 */
const BLACKLISTED_STANDALONE = new Set([
  'land', 'motor', 'auto', 'group', 'company', 'corporation', 'inc', 'llc', 'ltd',
]);

/**
 * Corporate suffix tokens that incur a score penalty (prefer "SKODA" over
 * "SKODA AUTO A.S.").
 */
const CORPORATE_SUFFIXES = new Set([
  'motor', 'motors', 'corporation', 'company', 'group', 'holdings',
  'automotive', 'industries', 'international', 'enterprises', 'auto',
]);

/**
 * Override map: for these normalized canonical names, use custom required
 * tokens instead of all canonical tokens.
 *
 * Handles cases where the canonical name has generic words not present in
 * NHTSA names:
 *   "DS Automobiles" → NHTSA "DS"  (drop "automobiles")
 *   "Ssangyong - KGM" → NHTSA "SSANGYONG"  (drop "kgm")
 *
 * useHighThreshold: true forces threshold=60 (multi-token level) even when
 * the override has only 1 required token. Use this when the token is short
 * and could produce false positives via the +60 token-containment path
 * (e.g. "ds" matches "D'S FIBERGLASS" after apostrophe removal).
 *
 * Key: normalizeMakeName(canonicalName)
 */
interface MatchOverride {
  tokens: string[];
  useHighThreshold?: boolean;
}

const MATCH_OVERRIDES: Record<string, MatchOverride> = {
  // "DS Automobiles" → NHTSA "DS" (if it exists).
  // useHighThreshold=true: rejects "D'S FIBERGLASS" (score 59.4 < 60).
  'ds automobiles': { tokens: ['ds'], useHighThreshold: true },
  // "Ssangyong - KGM" → NHTSA "SSANGYONG"
  'ssangyong kgm': { tokens: ['ssangyong'] },
};

/** Returns true if `text` contains `word` as a whole word (space-delimited). */
function hasWholeWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(?:^|\\s)' + escaped + '(?:\\s|$)').test(text);
}

interface ScoredCandidate {
  make: NhtsaAllMake;
  score: number;
  nhtsaNorm: string;
}

/**
 * Score a single NHTSA candidate against the canonical allowlist name.
 * Returns -Infinity if the candidate violates a hard rule.
 *
 * Scoring:
 *   +100  exact normalized match
 *   +80   bidirectional prefix match (word boundary)
 *   +60   all required-token containment (whole-word)
 *   +20   single-token substring (whole-word) — only for single-token canon
 *   -(len * 0.05)  length penalty (prefer shorter/cleaner names)
 *   -20   if candidate contains corporate suffix tokens
 */
function scoreCandidate(
  nhtsaNorm: string,
  canonNorm: string,
  requiredTokens: string[],
  effectiveIsMultiToken: boolean,
): number {
  const nhtsaTokens = nhtsaNorm.split(/\s+/).filter(Boolean);

  // Hard rule: if ALL tokens of candidate are blacklisted standalone words → reject
  if (nhtsaTokens.length > 0 && nhtsaTokens.every((t) => BLACKLISTED_STANDALONE.has(t))) {
    return -Infinity;
  }

  // Hard rule: multi-token canon → single short candidate (< 4 chars) → reject
  if (effectiveIsMultiToken && nhtsaNorm.length < 4) {
    return -Infinity;
  }

  let score = 0;

  // +100 exact normalized match
  if (nhtsaNorm === canonNorm) {
    score += 100;
  }
  // +80 prefix match (bidirectional, word boundary)
  else if (
    (nhtsaNorm.length < canonNorm.length &&
      canonNorm.startsWith(nhtsaNorm) &&
      canonNorm[nhtsaNorm.length] === ' ') ||
    (canonNorm.length < nhtsaNorm.length &&
      nhtsaNorm.startsWith(canonNorm) &&
      nhtsaNorm[canonNorm.length] === ' ')
  ) {
    score += 80;
  }
  // +60 all required-token containment (every required token in nhtsaNorm as whole word)
  else if (requiredTokens.length > 0 && requiredTokens.every((t) => hasWholeWord(nhtsaNorm, t))) {
    score += 60;
  }
  // +20 single-token substring (whole-word) — only for single-token canon
  else if (!effectiveIsMultiToken && hasWholeWord(nhtsaNorm, canonNorm)) {
    score += 20;
  } else {
    return -Infinity; // no structural match
  }

  // Penalty: length (prefer shorter/cleaner names)
  score -= nhtsaNorm.length * 0.05;

  // Penalty: corporate suffixes
  const corpCount = nhtsaTokens.filter((t) => CORPORATE_SUFFIXES.has(t)).length;
  if (corpCount > 0) score -= 20;

  return score;
}

/**
 * Find the best NHTSA make match for a canonical allowlist name.
 *
 * Uses a scoring system with hard rules to avoid wrong matches:
 *   - "Land Rover" will NOT match NHTSA "LAND" (blacklisted standalone)
 *   - "Austin Healey" will NOT match "AUSTIN ELECTRIC" (missing "healey" token)
 *   - "DS Automobiles" WILL match "DS" via override
 *
 * Logs top 3 candidates (with scores) when no match passes the threshold.
 */
function findBestNhtsaMatch(
  canonicalName: string,
  normIndex: Map<string, NhtsaAllMake[]>,
): NhtsaAllMake | null {
  const canonNorm = normalizeMakeName(canonicalName);
  const canonTokens = canonNorm.split(/\s+/).filter(Boolean);
  const isMultiToken = canonTokens.length >= 2;

  // Check for override: use custom required tokens
  const overrideConfig = MATCH_OVERRIDES[canonNorm];
  const overrideTokens = overrideConfig?.tokens;
  const requiredTokens = overrideTokens ?? canonTokens;
  // useHighThreshold forces threshold=60 even for single-token overrides
  const effectiveIsMultiToken = overrideConfig?.useHighThreshold ?? (overrideTokens ? overrideTokens.length >= 2 : isMultiToken);

  const scored: ScoredCandidate[] = [];

  for (const [nhtsaNorm, makes] of normIndex) {
    // Performance: for multi-token canon (no override), skip candidates that
    // don't contain ALL required tokens — avoids scoring 12k entries fully
    if (isMultiToken && !overrideConfig) {
      if (!requiredTokens.every((t) => hasWholeWord(nhtsaNorm, t))) continue;
    }

    const s = scoreCandidate(nhtsaNorm, canonNorm, requiredTokens, effectiveIsMultiToken);
    if (s === -Infinity) continue;

    // Pick best make from this norm group (shortest name = most canonical)
    const best = [...makes].sort((a, b) => a.Make_Name.length - b.Make_Name.length)[0];
    scored.push({ make: best, score: s, nhtsaNorm });
  }

  if (scored.length === 0) return null;

  scored.sort((a, b) => b.score - a.score);

  const threshold = effectiveIsMultiToken ? 60 : 40;

  if (scored[0].score < threshold) {
    // Log top 3 for debugging
    const top3 = scored.slice(0, 3);
    console.log(
      '   ℹ️  "' + canonicalName + '" — below threshold (best=' +
      scored[0].score.toFixed(1) + '). Top: ' +
      top3.map((c) => '"' + c.make.Make_Name + '"(' + c.score.toFixed(1) + ')').join(', '),
    );
    return null;
  }

  return scored[0].make;
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. MAIN
// ─────────────────────────────────────────────────────────────────────────────

async function main() {
  const t0 = Date.now();

  // nhtsaIdMap: normalizedCanonicalName -> NHTSA numeric Make_ID (for model fetching)
  const nhtsaIdMap = new Map<string, number>();
  // seenNorm: tracks normalized names already added to avoid duplicates
  const seenNorm = new Set<string>();

  // ── PHASE 1: GetMakesForVehicleType/car ──────────────────────────────────
  console.log('━━━ PHASE 1: GetMakesForVehicleType/car ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📡  Fetching...');

  const carTypeResp = (await fetchWithRetry(
    'https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/car?format=json',
  )) as NhtsaResponse<NhtsaCarMake>;

  const carTypeMakes = carTypeResp.Results ?? [];
  console.log('   ✓  ' + carTypeMakes.length + ' makes from GetMakesForVehicleType/car');

  // Build rows with canonical names, deduplicated by normalized name
  const phase1Rows: Array<{ name: string; slug: string; source: string }> = [];

  for (const m of carTypeMakes) {
    const raw = m.MakeName?.trim();
    if (!raw) continue;
    const canonical = getCanonicalName(raw) ?? raw;
    const norm = normalizeMakeName(canonical);
    if (seenNorm.has(norm)) continue;
    seenNorm.add(norm);
    nhtsaIdMap.set(norm, m.MakeId);
    phase1Rows.push({ name: canonical, slug: makeSlug(canonical), source: 'vpic' });
  }

  console.log('   Built ' + phase1Rows.length + ' unique rows');

  // Upsert — onConflict: 'name' matches car_makes_name_unique constraint
  const CHUNK = 200;
  let upserted1 = 0;
  for (let i = 0; i < phase1Rows.length; i += CHUNK) {
    const chunk = phase1Rows.slice(i, i + CHUNK).map((r) => ({ ...r, is_visible: false }));
    const { error } = await svc
      .from('car_makes')
      .upsert(chunk, { onConflict: 'name', ignoreDuplicates: false });
    if (error) {
      console.error('   ❌  Upsert error (chunk ' + (Math.floor(i / CHUNK) + 1) + '): ' + error.message);
    } else {
      upserted1 += chunk.length;
    }
  }
  console.log('   ✓  ' + upserted1 + ' makes upserted\n');

  // ── Apply visibility from Phase 1 ────────────────────────────────────────
  console.log('🔍  Setting is_visible (Phase 1)...');

  // Reset all to false
  await svc
    .from('car_makes')
    .update({ is_visible: false })
    .neq('id', '00000000-0000-0000-0000-000000000000');

  // Fetch all DB makes
  const { data: allDbMakes } = await svc
    .from('car_makes')
    .select('id, name, slug')
    .order('name');

  if (!allDbMakes) {
    console.error('❌  Cannot fetch DB makes');
    process.exit(1);
  }

  const visibleIds: string[] = [];
  const visibleNames: string[] = [];

  for (const row of allDbMakes) {
    if (isAllowedMake(row.name as string)) {
      visibleIds.push(row.id as string);
      visibleNames.push(row.name as string);
    }
  }

  // Set visible in chunks of 100
  for (let i = 0; i < visibleIds.length; i += 100) {
    const { error } = await svc
      .from('car_makes')
      .update({ is_visible: true })
      .in('id', visibleIds.slice(i, i + 100));
    if (error) console.error('   ❌  Visibility update error: ' + error.message);
  }

  console.log('   ✓  ' + visibleIds.length + ' visible after Phase 1');

  // Find unmatched allowlist entries
  const matchedNorm = new Set(visibleNames.map(normalizeMakeName));
  const unmatched = ALLOWED_MAKES.filter((a) => !matchedNorm.has(normalizeMakeName(a)));
  console.log('   ⚠️  ' + unmatched.length + ' allowlist entries unmatched after Phase 1');
  if (unmatched.length > 0 && unmatched.length <= 40) {
    unmatched.forEach((u) => console.log('      - "' + u + '"'));
  }
  console.log('');

  // ── PHASE 2: Fallback — getallmakes ──────────────────────────────────────
  let phase2Matched = 0;
  // stillUnmatched is declared here so Phase 3 can access it
  let stillUnmatched: string[] = [...unmatched];

  if (!SKIP_FALLBACK && unmatched.length > 0) {
    console.log('━━━ PHASE 2: getallmakes fallback ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📡  Fetching all makes (~12,000)...');

    const allMakesResp = (await fetchWithRetry(
      'https://vpic.nhtsa.dot.gov/api/vehicles/getallmakes?format=json',
    )) as NhtsaResponse<NhtsaAllMake>;

    const allMakes = allMakesResp.Results ?? [];
    console.log('   ✓  ' + allMakes.length + ' total makes from getallmakes');

    // Build normalized index: normName -> [NhtsaAllMake, ...]
    const normIndex = new Map<string, NhtsaAllMake[]>();
    for (const m of allMakes) {
      const norm = normalizeMakeName(m.Make_Name);
      if (!normIndex.has(norm)) normIndex.set(norm, []);
      normIndex.get(norm)!.push(m);
    }

    // For each unmatched allowlist entry, find best NHTSA match
    const fallbackRows: Array<{ name: string; slug: string; source: string }> = [];
    const fallbackNhtsaIds: number[] = [];
    stillUnmatched = []; // reset — will be repopulated below

    for (const canonical of unmatched) {
      const match = findBestNhtsaMatch(canonical, normIndex);
      if (match) {
        const norm = normalizeMakeName(canonical);
        if (!seenNorm.has(norm)) {
          seenNorm.add(norm);
          nhtsaIdMap.set(norm, match.Make_ID);
          fallbackRows.push({
            name: canonical,
            slug: makeSlug(canonical),
            source: 'vpic',
          });
          fallbackNhtsaIds.push(match.Make_ID);
          console.log('   ✓  "' + canonical + '" -> NHTSA "' + match.Make_Name + '" (id=' + match.Make_ID + ')');
        }
      } else {
        stillUnmatched.push(canonical);
      }
    }

    phase2Matched = fallbackRows.length;

    if (fallbackRows.length > 0) {
      console.log('\n💾  Upserting ' + fallbackRows.length + ' fallback makes...');

      for (let i = 0; i < fallbackRows.length; i += CHUNK) {
        const chunk = fallbackRows.slice(i, i + CHUNK).map((r) => ({
          ...r,
          is_visible: true, // set visible immediately
        }));
        const { error } = await svc
          .from('car_makes')
          .upsert(chunk, { onConflict: 'name', ignoreDuplicates: false });
        if (error) console.error('   ❌  Fallback upsert error: ' + error.message);
      }

      console.log('   ✓  ' + fallbackRows.length + ' fallback makes upserted with is_visible=true');
    }

    if (stillUnmatched.length > 0) {
      console.log('\n   ℹ️  ' + stillUnmatched.length + ' allowlist entries not found in NHTSA:');
      stillUnmatched.forEach((u) => console.log('      - "' + u + '"'));
    }
    console.log('');
  }

  // ── PHASE 3: Manual makes (allowlist entries absent from NHTSA) ──────────
  let phase3Manual = 0;

  if (stillUnmatched.length > 0) {
    console.log('━━━ PHASE 3: Manual makes ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('💾  Upserting ' + stillUnmatched.length + ' manual makes (source=manual)...');

    const manualRows = stillUnmatched.map((canonical) => ({
      name: canonical,
      slug: makeSlug(canonical),
      source: 'manual',
      is_visible: true,
    }));

    for (let i = 0; i < manualRows.length; i += CHUNK) {
      const chunk = manualRows.slice(i, i + CHUNK);
      const { error } = await svc
        .from('car_makes')
        .upsert(chunk, { onConflict: 'name', ignoreDuplicates: false });
      if (error) console.error('   ❌  Manual upsert error: ' + error.message);
    }

    stillUnmatched.forEach((name) => console.log('   ✓  manual make created: "' + name + '"'));
    phase3Manual = manualRows.length;
    console.log('\n   ✓  ' + phase3Manual + ' manual makes upserted with is_visible=true\n');
  }

  // ── Final visible count ───────────────────────────────────────────────────
  const { count: finalVisible } = await svc
    .from('car_makes')
    .select('*', { count: 'exact', head: true })
    .eq('is_visible', true);

  console.log('📊  Total visible makes in DB: ' + (finalVisible ?? '?') + '\n');

  if (SKIP_MODELS) {
    console.log('⏭️   --skip-models: skipping model import.');
    printSummary(t0, upserted1, finalVisible ?? 0, phase2Matched, phase3Manual, stillUnmatched.length - phase3Manual, 0);
    return;
  }

  // ── PHASE 3: Models ───────────────────────────────────────────────────────
  console.log('━━━ PHASE 3: Models ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  // Fetch all visible makes from DB (includes Phase 1, Phase 2, and Phase 3 makes)
  const { data: visibleDbMakes } = await svc
    .from('car_makes')
    .select('id, name, source')
    .eq('is_visible', true)
    .order('name');

  if (!visibleDbMakes || visibleDbMakes.length === 0) {
    console.log('   No visible makes found — skipping models.');
    printSummary(t0, upserted1, finalVisible ?? 0, phase2Matched, phase3Manual, 0, 0);
    return;
  }

  // Build list of makes with their NHTSA IDs
  const makesForModels: Array<{ dbId: string; name: string; nhtsaId: number }> = [];

  for (const row of visibleDbMakes) {
    // Manual makes have no NHTSA models — skip silently
    if ((row.source as string) === 'manual') continue;
    const norm = normalizeMakeName(row.name as string);
    const nhtsaId = nhtsaIdMap.get(norm);
    if (nhtsaId !== undefined) {
      makesForModels.push({ dbId: row.id as string, name: row.name as string, nhtsaId });
    } else {
      console.warn('   ⚠️  No NHTSA ID for "' + row.name + '" — skipping models');
    }
  }

  console.log('📡  Fetching models for ' + makesForModels.length + ' makes (concurrency=' + CONCURRENCY + ')...\n');

  let totalModels = 0;
  let failedMakes = 0;

  await runWithConcurrency(
    makesForModels,
    CONCURRENCY,
    async ({ dbId, name, nhtsaId }, idx) => {
      const progress = '[' + (idx + 1) + '/' + makesForModels.length + ']';
      try {
        const resp = (await fetchWithRetry(
          'https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeId/' + nhtsaId + '?format=json',
        )) as NhtsaResponse<NhtsaModel>;

        const models = resp.Results ?? [];
        if (models.length === 0) {
          console.log('   ' + progress + ' ' + name + ': 0 models');
          return;
        }

        // Deduplicate model names within this make
        const seenModelNames = new Set<string>();
        const modelRows = models
          .filter((m) => {
            const mName = m.Model_Name?.trim();
            if (!mName) return false;
            const key = mName.toLowerCase();
            if (seenModelNames.has(key)) return false;
            seenModelNames.add(key);
            return true;
          })
          .map((m) => ({
            make_id: dbId,
            name: m.Model_Name.trim(),
            slug: makeSlug(m.Model_Name.trim()),
            source: 'vpic',
          }));

        if (modelRows.length === 0) return;

        // Upsert in chunks of 50 — onConflict: 'make_id,name' matches car_models_make_name_unique
        for (let i = 0; i < modelRows.length; i += 50) {
          const chunk = modelRows.slice(i, i + 50);
          const { error } = await svc
            .from('car_models')
            .upsert(chunk, { onConflict: 'make_id,name', ignoreDuplicates: false });
          if (error) {
            console.error('   ' + progress + ' ' + name + ': model upsert error: ' + error.message);
          }
        }

        totalModels += modelRows.length;
        console.log('   ' + progress + ' ' + name + ': ' + modelRows.length + ' models');
      } catch (err) {
        failedMakes++;
        console.error('   ' + progress + ' ' + name + ': FAILED — ' + (err instanceof Error ? err.message : String(err)));
      }
    },
  );

  printSummary(t0, upserted1, finalVisible ?? 0, phase2Matched, phase3Manual, stillUnmatched.length - phase3Manual, totalModels, failedMakes);
}

function printSummary(
  t0: number,
  upserted: number,
  visible: number,
  fallbackMatched: number,
  manualMakes: number,
  trulyUnmatched: number,
  models: number,
  failedMakes = 0,
) {
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('\n' + '─'.repeat(60));
  console.log('✅  Import complete!');
  console.log('   Makes upserted (Phase 1) : ' + upserted);
  console.log('   Makes matched (Phase 2)  : ' + fallbackMatched);
  console.log('   Manual makes (Phase 3)   : ' + manualMakes);
  console.log('   Total visible            : ' + visible);
  console.log('   Truly unmatched          : ' + trulyUnmatched);
  console.log('   Models upserted          : ' + models);
  if (failedMakes > 0) console.log('   Makes failed             : ' + failedMakes);
  console.log('   Time elapsed             : ' + elapsed + 's');
  console.log('─'.repeat(60) + '\n');
}

main().catch((err) => {
  console.error('\n❌  Import failed: ' + (err instanceof Error ? err.message : String(err)));
  process.exit(1);
});
