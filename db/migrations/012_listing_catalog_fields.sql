-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 012: Listing Catalog Fields
--
-- Changes:
--   1. Add is_active to car_model_groups  (soft-hide individual model lines)
--   2. Add is_active to car_model_variants (replaces status='pending' pattern)
--   3. Add catalog FK columns to cars:
--        make_id    → car_makes(id)
--        model_id   → car_model_groups(id)   (the "Model/Series" layer)
--        variant_id → car_model_variants(id) (nullable)
--   4. Add mandatory listing detail columns to cars:
--        fuel, transmission, engine_cc, power_kw, doors
--   5. Best-effort backfill: match existing cars.make → car_makes.name
--      and cars.model → car_model_variants.name to set make_id/model_id/variant_id
--   6. Update RLS policies for car_model_groups and car_model_variants
--      to filter by is_active = true
--
-- ROLLBACK:
--   ALTER TABLE car_model_groups DROP COLUMN IF EXISTS is_active;
--   ALTER TABLE car_model_variants DROP COLUMN IF EXISTS is_active;
--   ALTER TABLE cars DROP COLUMN IF EXISTS make_id;
--   ALTER TABLE cars DROP COLUMN IF EXISTS model_id;
--   ALTER TABLE cars DROP COLUMN IF EXISTS variant_id;
--   ALTER TABLE cars DROP COLUMN IF EXISTS fuel;
--   ALTER TABLE cars DROP COLUMN IF EXISTS transmission;
--   ALTER TABLE cars DROP COLUMN IF EXISTS engine_cc;
--   ALTER TABLE cars DROP COLUMN IF EXISTS power_kw;
--   ALTER TABLE cars DROP COLUMN IF EXISTS doors;
--   DROP TABLE IF EXISTS catalog_backfill_log;
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. is_active on car_model_groups ─────────────────────────────────────────

ALTER TABLE car_model_groups
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_car_model_groups_is_active
  ON car_model_groups (make_id, is_active);

COMMENT ON COLUMN car_model_groups.is_active
  IS 'When false, model line is hidden from public catalog (soft-delete).';

-- ── 2. is_active on car_model_variants ───────────────────────────────────────

ALTER TABLE car_model_variants
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- Sync is_active with existing status column:
-- approved → is_active = true, pending → is_active = false
UPDATE car_model_variants SET is_active = false WHERE status = 'pending';
UPDATE car_model_variants SET is_active = true  WHERE status = 'approved';

CREATE INDEX IF NOT EXISTS idx_car_model_variants_is_active
  ON car_model_variants (group_id, is_active);

COMMENT ON COLUMN car_model_variants.is_active
  IS 'When false, variant is hidden from public catalog. Synced from status column.';

-- ── 3. Catalog FK columns on cars ────────────────────────────────────────────
-- All nullable — existing rows are unaffected.

ALTER TABLE cars
  ADD COLUMN IF NOT EXISTS make_id    UUID REFERENCES car_makes(id)          ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS model_id   UUID REFERENCES car_model_groups(id)   ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS variant_id UUID REFERENCES car_model_variants(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_cars_make_id    ON cars (make_id);
CREATE INDEX IF NOT EXISTS idx_cars_model_id   ON cars (model_id);
CREATE INDEX IF NOT EXISTS idx_cars_variant_id ON cars (variant_id);

COMMENT ON COLUMN cars.make_id
  IS 'FK to car_makes. Set when listing is created via the catalog picker.';
COMMENT ON COLUMN cars.model_id
  IS 'FK to car_model_groups (the Model/Series layer, e.g. "3 Series"). Set via catalog picker.';
COMMENT ON COLUMN cars.variant_id
  IS 'FK to car_model_variants (e.g. "320d"). Optional — set when user selects a variant.';

-- ── 4. Mandatory listing detail columns ──────────────────────────────────────
-- All nullable for backward compat with existing listings.

ALTER TABLE cars
  ADD COLUMN IF NOT EXISTS fuel TEXT
    CHECK (fuel IS NULL OR fuel IN ('petrol','diesel','hybrid','electric','lpg','cng','other')),
  ADD COLUMN IF NOT EXISTS transmission TEXT
    CHECK (transmission IS NULL OR transmission IN ('manual','automatic','semi-automatic','cvt','other')),
  ADD COLUMN IF NOT EXISTS engine_cc INTEGER
    CHECK (engine_cc IS NULL OR engine_cc > 0),
  ADD COLUMN IF NOT EXISTS power_kw INTEGER
    CHECK (power_kw IS NULL OR power_kw > 0),
  ADD COLUMN IF NOT EXISTS doors INTEGER
    CHECK (doors IS NULL OR doors IN (2, 3, 4, 5));

-- Tighten year constraint (existing CHECK was 1900..current+1 in app layer only)
-- Add a DB-level check. Use 1950 as lower bound per requirements.
-- NOTE: If a CHECK constraint already exists on year, this is a no-op guard.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_name = 'cars_year_range'
  ) THEN
    ALTER TABLE cars
      ADD CONSTRAINT cars_year_range
      CHECK (year BETWEEN 1950 AND EXTRACT(YEAR FROM NOW())::INTEGER + 1);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_cars_fuel         ON cars (fuel);
CREATE INDEX IF NOT EXISTS idx_cars_transmission ON cars (transmission);

COMMENT ON COLUMN cars.fuel
  IS 'Fuel type: petrol, diesel, hybrid, electric, lpg, cng, other.';
COMMENT ON COLUMN cars.transmission
  IS 'Transmission type: manual, automatic, semi-automatic, cvt, other.';
COMMENT ON COLUMN cars.engine_cc
  IS 'Engine displacement in cubic centimetres (e.g. 1998 for 2.0L).';
COMMENT ON COLUMN cars.power_kw
  IS 'Engine power in kilowatts (e.g. 110 kW = ~150 hp).';
COMMENT ON COLUMN cars.doors
  IS 'Number of doors: 2, 3, 4, or 5.';

-- ── 5. Best-effort backfill ───────────────────────────────────────────────────
-- Log unmapped rows for inspection. Table is informational only.

CREATE TABLE IF NOT EXISTS catalog_backfill_log (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id     UUID        NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  cars_make  TEXT,
  cars_model TEXT,
  reason     TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE catalog_backfill_log
  IS 'Rows from the 012 backfill that could not be mapped to catalog IDs. Informational only.';

-- Backfill make_id: match cars.make (case-insensitive) → car_makes.name
UPDATE cars c
SET make_id = m.id
FROM car_makes m
WHERE c.make_id IS NULL
  AND lower(trim(c.make)) = lower(trim(m.name))
  AND m.is_active = true;

-- Backfill variant_id + model_id:
-- For each car that now has make_id, try to match cars.model → car_model_variants.name
-- within the same make. If found, also set model_id from the variant's group_id.
UPDATE cars c
SET
  variant_id = v.id,
  model_id   = COALESCE(v.group_id, c.model_id)
FROM car_model_variants v
WHERE c.make_id IS NOT NULL
  AND c.variant_id IS NULL
  AND v.make_id = c.make_id
  AND lower(trim(c.model)) = lower(trim(v.name))
  AND v.is_active = true;

-- Log cars that still have no make_id after backfill (unmapped)
INSERT INTO catalog_backfill_log (car_id, cars_make, cars_model, reason)
SELECT id, make, model, 'make not found in car_makes'
FROM cars
WHERE make_id IS NULL
  AND make IS NOT NULL
  AND make <> '';

-- Log cars with make_id but no model_id (make matched but model/variant not found)
INSERT INTO catalog_backfill_log (car_id, cars_make, cars_model, reason)
SELECT id, make, model, 'make matched but model/variant not found in catalog'
FROM cars
WHERE make_id IS NOT NULL
  AND model_id IS NULL
  AND model IS NOT NULL
  AND model <> '';

-- ── 6. RLS: car_model_groups — only return active groups ─────────────────────

-- Drop old unrestricted policy
DROP POLICY IF EXISTS "Public can read car_model_groups" ON car_model_groups;

-- New policy: only active groups visible to anon/auth
CREATE POLICY "Public can read active car_model_groups"
  ON car_model_groups FOR SELECT
  USING (is_active = true);

-- ── 7. RLS: car_model_variants — filter by is_active instead of status ────────

-- Drop old status-based policy
DROP POLICY IF EXISTS "Public can read approved car_model_variants" ON car_model_variants;

-- New policy: only active variants visible
CREATE POLICY "Public can read active car_model_variants"
  ON car_model_variants FOR SELECT
  USING (is_active = true);

-- ── Comments ──────────────────────────────────────────────────────────────────
COMMENT ON TABLE catalog_backfill_log
  IS 'Migration 012 backfill audit log. Safe to truncate after verification.';
