#!/usr/bin/env tsx
/**
 * scripts/run-migrations.ts
 *
 * Applies SQL migration files to Supabase via the Management API.
 * Requires SUPABASE_ACCESS_TOKEN env var (personal access token from
 * https://supabase.com/dashboard/account/tokens).
 *
 * Usage:
 *   SUPABASE_ACCESS_TOKEN=sbp_xxx npx tsx scripts/run-migrations.ts 015 016
 *   SUPABASE_ACCESS_TOKEN=sbp_xxx npx tsx scripts/run-migrations.ts --all
 */

import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { expand as dotenvExpand } from 'dotenv-expand';
import https from 'node:https';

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

for (const file of ['.env.local', '.env']) {
  const p = path.join(PROJECT_ROOT, file);
  if (fs.existsSync(p)) dotenvExpand(dotenv.config({ path: p, override: false }));
}

// ── Config ────────────────────────────────────────────────────────────────────

const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN ?? '';
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';

if (!ACCESS_TOKEN) {
  console.error('❌  SUPABASE_ACCESS_TOKEN is required.');
  console.error('   Get it from: https://supabase.com/dashboard/account/tokens');
  console.error('   Usage: SUPABASE_ACCESS_TOKEN=sbp_xxx npx tsx scripts/run-migrations.ts 015 016');
  process.exit(1);
}

// Extract project ref from Supabase URL: https://<ref>.supabase.co
const projectRef = SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
if (!projectRef) {
  console.error('❌  Could not extract project ref from NEXT_PUBLIC_SUPABASE_URL:', SUPABASE_URL);
  process.exit(1);
}

console.log(`\n🔧  Supabase project: ${projectRef}`);

// ── HTTP helper ───────────────────────────────────────────────────────────────

function postJson(url: string, body: unknown, token: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const urlObj = new URL(url);
    const req = https.request({
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    }, (res) => {
      let data = '';
      res.on('data', (chunk: string) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body: data }));
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

// ── Run SQL via Management API ────────────────────────────────────────────────

async function runSql(sql: string, label: string): Promise<boolean> {
  const url = `https://api.supabase.com/v1/projects/${projectRef}/database/query`;
  const res = await postJson(url, { query: sql }, ACCESS_TOKEN);

  if (res.status === 200 || res.status === 201) {
    console.log(`   ✅  ${label} — OK`);
    return true;
  } else {
    console.error(`   ❌  ${label} — HTTP ${res.status}`);
    try {
      const parsed = JSON.parse(res.body);
      console.error(`      ${parsed.message ?? res.body}`);
    } catch {
      console.error(`      ${res.body.slice(0, 300)}`);
    }
    return false;
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const runAll = args.includes('--all');

  const migrationsDir = path.join(PROJECT_ROOT, 'db', 'migrations');
  const allFiles = fs.readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  let filesToRun: string[];

  if (runAll) {
    filesToRun = allFiles;
  } else {
    // Filter by numeric prefix provided as args (e.g. "015" "016")
    const prefixes = args.filter((a) => /^\d+$/.test(a));
    if (prefixes.length === 0) {
      console.error('❌  Provide migration numbers (e.g. 015 016) or --all');
      process.exit(1);
    }
    filesToRun = allFiles.filter((f) => prefixes.some((p) => f.startsWith(p)));
    if (filesToRun.length === 0) {
      console.error(`❌  No migration files found matching: ${prefixes.join(', ')}`);
      console.error(`   Available: ${allFiles.join(', ')}`);
      process.exit(1);
    }
  }

  console.log(`\n📋  Migrations to apply (${filesToRun.length}):`);
  filesToRun.forEach((f) => console.log(`   - ${f}`));
  console.log();

  let ok = 0;
  let failed = 0;

  for (const file of filesToRun) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    console.log(`⚙️   Applying ${file}...`);
    const success = await runSql(sql, file);
    if (success) ok++; else failed++;
  }

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`✅  ${ok} succeeded  |  ❌  ${failed} failed`);
  console.log('─'.repeat(50));

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('❌  Fatal:', err);
  process.exit(1);
});
