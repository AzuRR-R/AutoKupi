-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 011: Catalog Allowlist — deactivate non-EU/BiH makes
--
-- WHY THIS IS NEEDED:
--   Migration 009 synced car_makes from the NHTSA vPIC API, which contains
--   thousands of US-specific makes (trailers, custom builders, Koenigsegg,
--   Bugatti, McLaren, obscure commercial vehicles, etc.).
--   Migration 010 added is_active (default true), so ALL existing vPIC rows
--   became active and were returned by /api/catalog/makes.
--
--   This migration:
--     a) Deactivates ALL existing makes (is_active = false)
--     b) Re-activates ONLY the EU/BiH mainstream allowlist
--
--   Rows are NOT deleted — historical data is preserved.
--   The seed importer (scripts/import-catalog-seed.ts) will upsert its own
--   makes with is_active = true, so running it after this migration is safe.
-- ─────────────────────────────────────────────────────────────────────────────

-- Step 1: Deactivate everything
UPDATE car_makes SET is_active = false;

-- Step 2: Re-activate only the EU/BiH allowlist by slug
-- Slugs must match exactly what exists in car_makes.slug
-- (vPIC slugs are lowercase-hyphenated; seed slugs are set by import script)
UPDATE car_makes
SET is_active = true
WHERE slug IN (
  -- German
  'bmw',
  'audi',
  'mercedes-benz',
  'volkswagen',
  'vw',               -- seed uses 'vw'; vPIC may use 'volkswagen' — activate both
  'opel',
  'porsche',
  -- French
  'peugeot',
  'renault',
  'citroen',
  'ds',
  'ds-automobiles',
  -- Italian
  'fiat',
  'alfa-romeo',
  'ferrari',
  'lamborghini',
  'lancia',
  -- Japanese
  'toyota',
  'honda',
  'nissan',
  'mazda',
  'mitsubishi',
  'subaru',
  'suzuki',
  'lexus',
  -- Korean
  'hyundai',
  'kia',
  -- Czech / Slovak
  'skoda',
  -- British
  'land-rover',
  'jaguar',
  'mini',
  'bentley',
  'rolls-royce',
  'aston-martin',
  -- Swedish
  'volvo',
  -- American (mainstream in BiH)
  'ford',
  'jeep',
  -- Spanish
  'seat',
  'cupra',
  -- Other mainstream
  'dacia',
  'tesla',
  'smart',
  'mg'
);

-- Verify: show counts (informational — does not affect migration outcome)
-- SELECT is_active, COUNT(*) FROM car_makes GROUP BY is_active ORDER BY is_active;
