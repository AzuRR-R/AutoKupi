#!/usr/bin/env tsx
/**
 * scripts/import-catalog-seed.ts
 *
 * Imports the locked car catalog from catalog/seed/*.json into Supabase.
 * Uses service role client — no HTTP server needed.
 * Idempotent: safe to run multiple times (upsert on conflict).
 *
 * ⚠️  SECURITY WARNING ⚠️
 * ─────────────────────────────────────────────────────────────────────────────
 * NEVER paste your SUPABASE_SERVICE_ROLE_KEY into chat, logs, or bug reports.
 * This script intentionally prints only the KEY LENGTH, never the key itself.
 * The service role key bypasses ALL Row Level Security — treat it like a
 * root password. Store it only in .env.local (which is git-ignored).
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * SETUP
 *   Ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are in .env.local
 *
 *     npx tsx scripts/import-catalog-seed.ts
 *
 * If you see "fetch failed" / ECONNREFUSED, try:
 *     NODE_OPTIONS=--dns-result-order=ipv4first npx tsx scripts/import-catalog-seed.ts
 *
 * JSON format expected per file:
 *   {
 *     "make": { "slug": "bmw", "name": "BMW" },
 *     "groups": [
 *       { "slug": "3-series", "name": "3 Series", "sortOrder": 10,
 *         "variants": [
 *           { "slug": "320d", "name": "320d", "sortOrder": 20 }
 *         ]
 *       }
 *     ]
 *   }
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1. ENV LOADING (must run before any process.env reads)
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

const ENV_FILES = ['.env.local', `.env.${nodeEnv}`, '.env'];
const envLoaded: string[] = [];

for (const file of ENV_FILES) {
  const filePath = path.join(PROJECT_ROOT, file);
  if (fs.existsSync(filePath)) {
    const parsed = dotenv.config({ path: filePath, override: false });
    dotenvExpand(parsed);
    envLoaded.push(file);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. IMPORTS (after env is loaded)
// ─────────────────────────────────────────────────────────────────────────────

// Use undici's fetch for reliable DNS resolution in Node scripts.
// Node's built-in fetch (v18+) can fail with ECONNREFUSED on some systems
// due to IPv6/IPv4 ordering issues. undici always uses IPv4 first.
import { fetch } from 'undici';
import { createClient } from '@supabase/supabase-js';

// ─────────────────────────────────────────────────────────────────────────────
// 3. CONFIG & VALIDATION
// ─────────────────────────────────────────────────────────────────────────────

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

// ⚠️  SECURITY: Never print the full key — only its length for diagnostics.
const keyDisplay = serviceKey.length > 0
  ? `len=${serviceKey.length} (first4=${serviceKey.slice(0, 4)}...)`
  : '(not set)';

const urlHost = (() => {
  try { return supabaseUrl ? new URL(supabaseUrl).host : '(not set)'; }
  catch { return '(invalid URL)'; }
})();

console.log('🔧  Env loading summary:');
console.log(`   Project root  : ${PROJECT_ROOT}`);
console.log(`   Node version  : ${process.version}`);
console.log(`   Files loaded  : ${envLoaded.length > 0 ? envLoaded.join(', ') : '(none found)'}`);
console.log(`   Supabase host : ${urlHost}`);
// ⚠️  SECURITY: Only print key metadata, NEVER the full key value.
console.log(`   Service key   : ${keyDisplay}\n`);

if (!supabaseUrl || supabaseUrl.includes('YOUR_REF') || supabaseUrl.trim() === '') {
  throw new Error(
    '\n❌  NEXT_PUBLIC_SUPABASE_URL is missing or invalid.\n' +
    '   → Add NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co to .env.local',
  );
}
if (!serviceKey || serviceKey.trim() === '') {
  throw new Error(
    '\n❌  SUPABASE_SERVICE_ROLE_KEY is missing.\n' +
    '   ⚠️  SECURITY: Never paste the key into chat or logs — only store it in .env.local\n' +
    '   → Add SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key> to .env.local',
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. SUPABASE SERVICE CLIENT
//    Pass undici fetch explicitly to avoid Node built-in fetch DNS issues.
// ─────────────────────────────────────────────────────────────────────────────

const svc = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    // undici fetch resolves IPv4 reliably — fixes "fetch failed" / ECONNREFUSED
    fetch: fetch as unknown as typeof globalThis.fetch,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. CONNECTIVITY CHECK
//    Fail fast with a clear message if Supabase is unreachable.
// ─────────────────────────────────────────────────────────────────────────────

async function checkConnectivity(): Promise<void> {
  try {
    // Lightweight query — just check we can reach the DB
    const { error } = await svc.from('car_makes').select('id').limit(1);
    if (error) {
      throw new Error(`Supabase query error: ${error.message}`);
    }
    console.log('✅  Supabase connectivity OK\n');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('\n❌  Cannot reach Supabase:');
    console.error(`   Host        : ${urlHost}`);
    console.error(`   Node version: ${process.version}`);
    console.error(`   Error       : ${msg}`);
    console.error('\n💡  Troubleshooting hints:');
    console.error('   1) Check NEXT_PUBLIC_SUPABASE_URL in .env.local');
    console.error('   2) Try: NODE_OPTIONS=--dns-result-order=ipv4first npx tsx scripts/import-catalog-seed.ts');
    console.error('   3) Check your internet / VPN connection');
    console.error('   4) Verify the Supabase project is not paused (free tier auto-pauses)\n');
    process.exit(1);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. ALLOWED MAKES ALLOWLIST
// ─────────────────────────────────────────────────────────────────────────────
// Mainstream EU/BiH makes + Porsche/Lamborghini/Ferrari.
// Excludes extreme exotics (Koenigsegg, Bugatti, McLaren, Pagani, etc.)
// and obscure/weird makes not relevant to the BiH market.
// Key = slug as used in seed JSON files.

const ALLOWED_MAKES = new Set<string>([
  // German
  'audi',
  'bmw',
  'mercedes-benz',
  'vw',
  'volkswagen',
  'opel',
  'porsche',
  // French
  'peugeot',
  'renault',
  'citroen',
  'ds',
  // Italian
  'fiat',
  'alfa-romeo',
  'ferrari',
  'lamborghini',
  'lancia',
  // Japanese
  'toyota',
  'honda',
  'nissan',
  'mazda',
  'mitsubishi',
  'subaru',
  'suzuki',
  'lexus',
  'infiniti',
  // Korean
  'hyundai',
  'kia',
  'genesis',
  // Czech / Slovak
  'skoda',
  // British
  'land-rover',
  'jaguar',
  'mini',
  'bentley',
  'rolls-royce',
  'aston-martin',
  // Swedish
  'volvo',
  'saab',
  // American
  'ford',
  'chevrolet',
  'jeep',
  'dodge',
  'cadillac',
  // Spanish
  'seat',
  'cupra',
  // Chinese (mainstream in BiH)
  'mg',
  'byd',
  // Other mainstream
  'dacia',
  'tesla',
  'smart',
]);

// ─────────────────────────────────────────────────────────────────────────────
// 7. SEED JSON TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface SeedVariant {
  slug: string;
  name: string;
  sortOrder: number;
}

interface SeedGroup {
  slug: string;
  name: string;
  sortOrder: number;
  variants: SeedVariant[];
}

interface SeedFile {
  make: { slug: string; name: string };
  groups: SeedGroup[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. MAIN
// ─────────────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🚗  Car Catalog Seed Import');
  console.log(`   Supabase host : ${urlHost}\n`);

  // Connectivity check first — fail fast with clear diagnostics
  await checkConnectivity();

  const seedDir = path.join(PROJECT_ROOT, 'catalog', 'seed');

  if (!fs.existsSync(seedDir)) {
    throw new Error(`Seed directory not found: ${seedDir}`);
  }

  const seedFiles = fs
    .readdirSync(seedDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  if (seedFiles.length === 0) {
    console.warn('⚠  No JSON files found in catalog/seed/');
    return;
  }

  console.log(`📂  Found ${seedFiles.length} seed file(s): ${seedFiles.join(', ')}\n`);

  let totalMakes = 0;
  let totalGroups = 0;
  let totalVariants = 0;
  let skippedMakes = 0;

  for (const fileName of seedFiles) {
    const filePath = path.join(seedDir, fileName);
    let seed: SeedFile;

    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      seed = JSON.parse(raw) as SeedFile;
    } catch (err) {
      console.error(`❌  Failed to parse ${fileName}: ${String(err)}`);
      continue;
    }

    const makeSlug = seed.make?.slug?.trim();
    const makeName = seed.make?.name?.trim();

    if (!makeSlug || !makeName) {
      console.warn(`⚠  Skipping ${fileName}: missing make.slug or make.name`);
      continue;
    }

    // ── Allowlist check ──────────────────────────────────────────────────────
    if (!ALLOWED_MAKES.has(makeSlug)) {
      console.log(`⏭  Skipping "${makeName}" (slug="${makeSlug}") — not in ALLOWED_MAKES`);
      skippedMakes++;
      continue;
    }

    console.log(`\n📦  Importing: ${makeName} (${makeSlug})`);

    // ── Upsert make ──────────────────────────────────────────────────────────
    const { data: makeRow, error: makeErr } = await svc
      .from('car_makes')
      .upsert(
        { name: makeName, slug: makeSlug, source: 'seed', is_active: true },
        { onConflict: 'slug', ignoreDuplicates: false },
      )
      .select('id')
      .single();

    if (makeErr || !makeRow) {
      console.error(`   ❌  Make upsert failed: ${makeErr?.message ?? 'no row returned'}`);
      continue;
    }

    const makeId = makeRow.id as string;
    totalMakes++;

    let groupCount = 0;
    let variantCount = 0;

    // ── Upsert groups + variants ─────────────────────────────────────────────
    for (const group of seed.groups ?? []) {
      if (!group.slug?.trim() || !group.name?.trim()) {
        console.warn(`   ⚠  Skipping group with missing slug/name in ${fileName}`);
        continue;
      }

      const { data: groupRow, error: groupErr } = await svc
        .from('car_model_groups')
        .upsert(
          {
            make_id: makeId,
            name: group.name.trim(),
            slug: group.slug.trim(),
            sort_order: group.sortOrder ?? 0,
          },
          { onConflict: 'make_id,name', ignoreDuplicates: false },
        )
        .select('id')
        .single();

      if (groupErr || !groupRow) {
        console.error(`   ❌  Group upsert failed for "${group.name}": ${groupErr?.message ?? 'no row'}`);
        continue;
      }

      const groupId = groupRow.id as string;
      groupCount++;

      // ── Upsert variants ────────────────────────────────────────────────────
      const variantRows = (group.variants ?? [])
        .filter((v) => v.slug?.trim() && v.name?.trim())
        .map((v) => ({
          make_id: makeId,
          group_id: groupId,
          name: v.name.trim(),
          slug: v.slug.trim(),
          sort_order: v.sortOrder ?? 0,
          source: 'seed',
          status: 'approved' as const,
        }));

      if (variantRows.length === 0) continue;

      // Upsert in chunks of 50 to stay well within Supabase limits
      const CHUNK = 50;
      for (let i = 0; i < variantRows.length; i += CHUNK) {
        const chunk = variantRows.slice(i, i + CHUNK);
        const { error: varErr } = await svc
          .from('car_model_variants')
          .upsert(chunk, { onConflict: 'make_id,name', ignoreDuplicates: false });

        if (varErr) {
          console.error(
            `   ❌  Variants upsert error for group "${group.name}" (chunk ${Math.floor(i / CHUNK) + 1}): ${varErr.message}`,
          );
        } else {
          variantCount += chunk.length;
        }
      }
    }

    console.log(`   ✓  groups=${groupCount}  variants=${variantCount}`);

    totalGroups += groupCount;
    totalVariants += variantCount;
  }

  console.log('\n✅  Import complete!');
  console.log(`   Makes imported   : ${totalMakes}`);
  console.log(`   Makes skipped    : ${skippedMakes} (not in allowlist)`);
  console.log(`   Groups imported  : ${totalGroups}`);
  console.log(`   Variants imported: ${totalVariants}`);
}

main().catch((err) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('\n❌  Import failed:', msg);

  // Extra hint for fetch/network errors
  if (msg.includes('fetch') || msg.includes('ECONNREFUSED') || msg.includes('ENOTFOUND')) {
    console.error('\n💡  Network error hint:');
    console.error(`   Host        : ${urlHost}`);
    console.error(`   Node version: ${process.version}`);
    console.error('   Try: NODE_OPTIONS=--dns-result-order=ipv4first npx tsx scripts/import-catalog-seed.ts');
  }

  process.exit(1);
});
