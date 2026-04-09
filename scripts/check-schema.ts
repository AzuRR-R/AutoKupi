#!/usr/bin/env tsx
/**
 * scripts/check-schema.ts
 * Checks which OVDB migration columns exist in the live DB.
 * Run: npx tsx scripts/check-schema.ts
 */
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
    if (parent === dir) throw new Error('no root');
    dir = parent;
  }
}
const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = findProjectRoot(path.dirname(__filename));
for (const f of ['.env.local', '.env']) {
  const p = path.join(PROJECT_ROOT, f);
  if (fs.existsSync(p)) dotenvExpand(dotenv.config({ path: p, override: false }));
}

import { createClient } from '@supabase/supabase-js';

async function main(): Promise<void> {
  const svc = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );

  const checks: Array<{ table: string; col: string }> = [
    { table: 'car_makes',           col: 'first_year' },
    { table: 'car_makes',           col: 'last_year' },
    { table: 'car_models',          col: 'first_year' },
    { table: 'car_models',          col: 'source' },
    { table: 'car_model_variants',  col: 'first_year' },
    { table: 'car_model_variants',  col: 'source' },
    { table: 'car_model_groups',    col: 'source' },
    { table: 'car_model_groups',    col: 'first_year' },
    { table: 'car_model_groups',    col: 'last_year' },
  ];

  console.log('\n🔍  Schema column check:\n');
  let missing = 0;
  for (const { table, col } of checks) {
    const { error } = await svc.from(table).select(col).limit(1);
    if (error) {
      console.log(`  ❌  MISSING  ${table}.${col}  (${error.message.slice(0, 80)})`);
      missing++;
    } else {
      console.log(`  ✅  EXISTS   ${table}.${col}`);
    }
  }

  console.log(`\n  ${missing === 0 ? '✅  All columns present — migrations applied!' : `❌  ${missing} column(s) missing — run migrations 015 + 016 first`}`);
  console.log();
}

main().catch((err) => { console.error('❌', err); process.exit(1); });
