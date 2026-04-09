-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 015: Add year-range columns for Open Vehicle DB import
--
-- Adds first_year / last_year to car_makes, car_models, car_model_variants.
-- These are nullable so existing rows are unaffected.
-- Populated by scripts/import-open-vehicle-db.ts (source='open_vehicle_db').
--
-- ROLLBACK:
--   ALTER TABLE car_makes           DROP COLUMN IF EXISTS first_year, DROP COLUMN IF EXISTS last_year;
--   ALTER TABLE car_models          DROP COLUMN IF EXISTS first_year, DROP COLUMN IF EXISTS last_year;
--   ALTER TABLE car_model_variants  DROP COLUMN IF EXISTS first_year, DROP COLUMN IF EXISTS last_year;
-- ─────────────────────────────────────────────────────────────────────────────

-- ── car_makes ─────────────────────────────────────────────────────────────────
ALTER TABLE car_makes
  ADD COLUMN IF NOT EXISTS first_year INTEGER,
  ADD COLUMN IF NOT EXISTS last_year  INTEGER;

COMMENT ON COLUMN car_makes.first_year IS 'Earliest model year from Open Vehicle DB (or other source).';
COMMENT ON COLUMN car_makes.last_year  IS 'Latest model year from Open Vehicle DB (or other source).';

-- ── car_models ────────────────────────────────────────────────────────────────
ALTER TABLE car_models
  ADD COLUMN IF NOT EXISTS first_year INTEGER,
  ADD COLUMN IF NOT EXISTS last_year  INTEGER;

COMMENT ON COLUMN car_models.first_year IS 'Earliest model year from Open Vehicle DB (or other source).';
COMMENT ON COLUMN car_models.last_year  IS 'Latest model year from Open Vehicle DB (or other source).';

-- ── car_model_variants ────────────────────────────────────────────────────────
ALTER TABLE car_model_variants
  ADD COLUMN IF NOT EXISTS first_year INTEGER,
  ADD COLUMN IF NOT EXISTS last_year  INTEGER;

COMMENT ON COLUMN car_model_variants.first_year IS 'Earliest model year for this variant/style.';
COMMENT ON COLUMN car_model_variants.last_year  IS 'Latest model year for this variant/style.';
