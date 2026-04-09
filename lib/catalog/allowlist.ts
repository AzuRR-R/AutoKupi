/**
 * lib/catalog/allowlist.ts
 *
 * Single source of truth for:
 *  - ALLOWED_MAKES  — the canonical display names that should be visible
 *  - normalizeMakeName() — canonical string for comparison (case/accent/punct insensitive)
 *  - makeSlug()          — URL-safe slug
 *  - isAllowedMake()     — checks whether a raw NHTSA name matches the allowlist
 *
 * Used by:
 *  - scripts/nhtsa-full-import.ts  (sets is_visible=true after import)
 *  - app/api/makes/route.ts        (public endpoint, returns visible makes)
 *  - app/api/models/route.ts       (validates make is visible)
 */

// ── Canonical allowlist ───────────────────────────────────────────────────────
// These are the DISPLAY names shown in the UI.
// The import script normalizes both these names and NHTSA names before comparing.

export const ALLOWED_MAKES: readonly string[] = [
  // Mainstream EU / BiH
  'Alfa Romeo',
  'Audi',
  'BMW',
  'Citroen',
  'Cupra',
  'Fiat',
  'Ford',
  'Hyundai',
  'Jeep',
  'Kia',
  'Mazda',
  'Mercedes-Benz',
  'Mitsubishi',
  'Nissan',
  'Opel',
  'Peugeot',
  'Renault',
  'Seat',
  'Skoda',
  'Suzuki',
  'Toyota',
  'Volkswagen',
  'Volvo',
  // Extended list (108 makes, total = 131)
  'Acura',
  'Aixam',
  'Alpina',
  'Asia Motors',
  'Aston Martin',
  'Austin',
  'Austin Healey',
  'BAIC',
  'BAW',
  'Bentley',
  'Borgward',
  'Brilliance',
  'Bugatti',
  'Buick',
  'BYD',
  'Cadillac',
  'Caterham',
  'Chery',
  'Chevrolet',
  'Chrysler',
  'Cobra',
  'Corvette',
  'Dacia',
  'Daewoo',
  'Daihatsu',
  'DeTomaso',
  'DFSK',
  'Dodge',
  'Dongfeng',
  'Drugi',
  'DS automobiles',
  'Elaris',
  'Ferrari',
  'Fisker',
  'Forthing',
  'Foton',
  'Geely',
  'Genesis',
  'GMC',
  'Gonow',
  'Great Wall',
  'GWM',
  'Holden',
  'Honda',
  'Honqi',
  'Hummer',
  'Ineos',
  'Infiniti',
  'Isuzu',
  'Jac',
  'Jaguar',
  'Königsegg',
  'Lada',
  'Lamborghini',
  'Lancia',
  'Land Rover',
  'Landwind',
  'Leapmotor',
  'Lexus',
  'Ligier',
  'Lincoln',
  'Lotus',
  'Lucid',
  'Lynk & Co',
  'Mahindra',
  'Maserati',
  'Maxus',
  'Maybach',
  'McLaren',
  'MG',
  'MINI',
  'Morgan',
  'Moskvitch',
  'NIO',
  'NSU',
  'Oldsmobile',
  'Piaggio',
  'Plymouth',
  'Polestar',
  'Pontiac',
  'Porsche',
  'Proton',
  'Rolls Royce',
  'Rover',
  'Saab',
  'Samand',
  'Santana',
  'Smart',
  'Spyker',
  'Ssangyong - KGM',
  'Subaru',
  'SWM',
  'Talbot',
  'Tata',
  'Tesla',
  'Togg',
  'Trabant',
  'Triumph',
  'TVR',
  'Voyah',
  'Wartburg',
  'WEY',
  'Wiesmann',
  'XEV',
  'Xiaomi',
  'XPeng',
  'Zastava',
  'Zeekr',
] as const;

// ── Normalization ─────────────────────────────────────────────────────────────

/**
 * Produces a canonical string for case/accent/punctuation-insensitive comparison.
 *
 * Examples:
 *   "ALFA ROMEO"      → "alfa romeo"
 *   "Mercedes-Benz"   → "mercedes benz"
 *   "MERCEDES-BENZ"   → "mercedes benz"
 *   "Königsegg"       → "konigsegg"   (ö → o via NFD decomposition)
 *   "KOENIGSEGG"      → "koenigsegg"  (handled via EXPLICIT_ALIASES)
 *   "Ssangyong - KGM" → "ssangyong kgm"
 *   "SSANGYONG"       → "ssangyong"   (handled via prefix match)
 *   "DS automobiles"  → "ds automobiles"
 *   "Lynk & Co"       → "lynk co"
 *   "Rolls Royce"     → "rolls royce"
 *   "ROLLS-ROYCE"     → "rolls royce"
 */
export function normalizeMakeName(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      // Decompose unicode: ö → o + combining diaeresis, é → e + combining acute, etc.
      .normalize('NFD')
      // Strip combining diacritical marks (U+0300–U+036F)
      .replace(/[\u0300-\u036f]/g, '')
      // Hyphens, en-dashes, em-dashes, underscores → space
      .replace(/[-–—_]/g, ' ')
      // Ampersand → space (handles "Lynk & Co")
      .replace(/&/g, ' ')
      // Remove any remaining non-alphanumeric, non-space characters
      .replace(/[^a-z0-9\s]/g, '')
      // Collapse multiple spaces
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/**
 * Produces a URL-safe slug.
 *
 * Examples:
 *   "Alfa Romeo"      → "alfa-romeo"
 *   "Mercedes-Benz"   → "mercedes-benz"
 *   "Königsegg"       → "konigsegg"
 *   "Ssangyong - KGM" → "ssangyong-kgm"
 *   "DS automobiles"  → "ds-automobiles"
 *   "Lynk & Co"       → "lynk-co"
 */
export function makeSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ── Allowlist matching ────────────────────────────────────────────────────────

/**
 * Normalized forms of all allowlist entries.
 * Built once at module load time.
 */
const _normalizedAllowlist: Set<string> = new Set(
  ALLOWED_MAKES.map(normalizeMakeName),
);

/**
 * Explicit aliases for NHTSA names that don't normalize to the same string
 * as their allowlist counterpart.
 *
 * Key   = normalizeMakeName(NHTSA name)
 * Value = true (just a presence set)
 *
 * Why these are needed:
 *   "Königsegg" → NFD → "konigsegg"  (ö stripped)
 *   "KOENIGSEGG" → "koenigsegg"       (different! oe ≠ o)
 *
 *   "Ssangyong - KGM" → "ssangyong kgm"
 *   "SSANGYONG"       → "ssangyong"   (handled by prefix match below)
 *
 *   "DS automobiles" → "ds automobiles"
 *   "DS"             → "ds"           (handled by prefix match below)
 */
const EXPLICIT_ALIASES: Set<string> = new Set([
  'koenigsegg', // NHTSA: "KOENIGSEGG" → allowlist: "Königsegg" (konigsegg ≠ koenigsegg)
  'kgm',        // NHTSA might use "KGM" as the new SsangYong brand name
]);

/**
 * Returns true if the given raw NHTSA make name should be visible (is in the allowlist).
 *
 * Matching strategy (in order):
 *  1. Exact match after normalization
 *  2. Explicit alias (for names that can't be matched by normalization alone)
 *  3. Prefix match: normalized NHTSA name is a prefix of a normalized allowlist name
 *     e.g. "ssangyong" matches "ssangyong kgm"
 *  4. Reverse prefix: normalized allowlist name is a prefix of normalized NHTSA name
 *     e.g. "ds" (allowlist "DS automobiles") matches NHTSA "DS AUTOMOBILES"
 */
export function isAllowedMake(nhtsaName: string): boolean {
  const norm = normalizeMakeName(nhtsaName);

  // 1. Exact match
  if (_normalizedAllowlist.has(norm)) return true;

  // 2. Explicit alias
  if (EXPLICIT_ALIASES.has(norm)) return true;

  // 3 & 4. Prefix matching (bidirectional)
  for (const allowed of _normalizedAllowlist) {
    // "ssangyong" starts with "ssangyong" (prefix of "ssangyong kgm")
    if (allowed.startsWith(norm + ' ')) return true;
    // "ds automobiles" starts with "ds" (prefix of "ds automobiles")
    if (norm.startsWith(allowed + ' ')) return true;
  }

  return false;
}

/**
 * Returns the canonical display name from the allowlist for a given NHTSA name,
 * or null if not in the allowlist.
 *
 * Used to store the canonical name in the DB instead of the raw NHTSA name.
 */
export function getCanonicalName(nhtsaName: string): string | null {
  const norm = normalizeMakeName(nhtsaName);

  // Exact match
  for (const canonical of ALLOWED_MAKES) {
    if (normalizeMakeName(canonical) === norm) return canonical;
  }

  // Explicit alias → find the allowlist entry that best matches
  if (EXPLICIT_ALIASES.has(norm)) {
    // "koenigsegg" → "Königsegg"
    if (norm === 'koenigsegg') return 'Königsegg';
    // "kgm" → "Ssangyong - KGM"
    if (norm === 'kgm') return 'Ssangyong - KGM';
  }

  // Prefix match
  for (const canonical of ALLOWED_MAKES) {
    const allowedNorm = normalizeMakeName(canonical);
    if (allowedNorm.startsWith(norm + ' ')) return canonical;
    if (norm.startsWith(allowedNorm + ' ')) return canonical;
  }

  return null;
}
