#!/usr/bin/env tsx
import { normalizeMakeName, makeSlug, isAllowedMake, getCanonicalName } from '../lib/catalog/allowlist.js';

const tests: [string, string, boolean, string | null][] = [
  ['ALFA ROMEO',       'alfa romeo',       true,  'Alfa Romeo'],
  ['Mercedes-Benz',    'mercedes benz',    true,  'Mercedes-Benz'],
  ['MERCEDES-BENZ',    'mercedes benz',    true,  'Mercedes-Benz'],
  ['Königsegg',        'konigsegg',        true,  'Königsegg'],
  ['KOENIGSEGG',       'koenigsegg',       true,  'Königsegg'],
  ['Ssangyong - KGM',  'ssangyong kgm',   true,  'Ssangyong - KGM'],
  ['SSANGYONG',        'ssangyong',        true,  'Ssangyong - KGM'],
  ['DS automobiles',   'ds automobiles',   true,  'DS automobiles'],
  ['DS',               'ds',               true,  'DS automobiles'],
  ['Lynk & Co',        'lynk co',          true,  'Lynk & Co'],
  ['ROLLS-ROYCE',      'rolls royce',      true,  'Rolls Royce'],
  ['LAND ROVER',       'land rover',       true,  'Land Rover'],
  ['VOLKSWAGEN',       'volkswagen',       true,  'Volkswagen'],
  ['UNKNOWN BRAND',    'unknown brand',    false, null],
  ['BUGATTI',          'bugatti',          true,  'Bugatti'],
  ['BMW',              'bmw',              true,  'BMW'],
  ['TOYOTA',           'toyota',           true,  'Toyota'],
  ['KGM',              'kgm',              true,  'Ssangyong - KGM'],
];

// Slug tests
const slugTests: [string, string][] = [
  ['Alfa Romeo',      'alfa-romeo'],
  ['Mercedes-Benz',   'mercedes-benz'],
  ['Königsegg',       'konigsegg'],
  ['Ssangyong - KGM', 'ssangyong-kgm'],
  ['DS automobiles',  'ds-automobiles'],
  ['Lynk & Co',       'lynk-co'],
  ['Rolls Royce',     'rolls-royce'],
];

let pass = 0, fail = 0;

console.log('\n── normalizeMakeName + isAllowedMake + getCanonicalName ──────────────');
for (const [input, expectedNorm, expectedAllowed, expectedCanonical] of tests) {
  const norm = normalizeMakeName(input);
  const allowed = isAllowedMake(input);
  const canonical = getCanonicalName(input);
  const ok = norm === expectedNorm && allowed === expectedAllowed;
  if (ok) pass++; else fail++;
  const icon = ok ? '✅' : '❌';
  console.log(
    `${icon} ${input.padEnd(22)} norm=${norm.padEnd(22)} allowed=${String(allowed).padEnd(6)} canonical=${canonical ?? 'null'}`
  );
  if (!ok) {
    if (norm !== expectedNorm) console.log(`   ↳ expected norm: "${expectedNorm}", got: "${norm}"`);
    if (allowed !== expectedAllowed) console.log(`   ↳ expected allowed: ${expectedAllowed}, got: ${allowed}`);
  }
}

console.log('\n── makeSlug ──────────────────────────────────────────────────────────');
for (const [input, expectedSlug] of slugTests) {
  const slug = makeSlug(input);
  const ok = slug === expectedSlug;
  if (ok) pass++; else fail++;
  const icon = ok ? '✅' : '❌';
  console.log(`${icon} ${input.padEnd(22)} → ${slug}`);
  if (!ok) console.log(`   ↳ expected: "${expectedSlug}", got: "${slug}"`);
}

console.log('\n' + '─'.repeat(60));
console.log(`Results: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
