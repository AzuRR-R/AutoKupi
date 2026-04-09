-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 016: Open Vehicle DB schema additions
--
-- Changes:
--   1. Add source / first_year / last_year to car_model_groups
--      (OVDB writes model lines into car_model_groups, not car_models)
--   2. Extend catalog_model_sources.source CHECK to include 'open_vehicle_db'
--
-- Run AFTER migration 015 (first_year/last_year on car_makes/car_models/car_model_variants).
--
-- ROLLBACK:
--   ALTER TABLE car_model_groups DROP COLUMN IF EXISTS source;
--   ALTER TABLE car_model_groups DROP COLUMN IF EXISTS first_year;
--   ALTER TABLE car_model_groups DROP COLUMN IF EXISTS last_year;
--   ALTER TABLE catalog_model_sources DROP CONSTRAINT IF EXISTS catalog_model_sources_source_check;
--   ALTER TABLE catalog_model_sources ADD CONSTRAINT catalog_model_sources_source_check
--     CHECK (source IN ('vpic', 'carquery', 'wikidata', 'manual'));
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. car_model_groups: add source + year columns ────────────────────────────
ALTER TABLE car_model_groups
  ADD COLUMN IF NOT EXISTS source     TEXT    NOT NULL DEFAULT 'import-catalog',
  ADD COLUMN IF NOT EXISTS first_year INTEGER,
  ADD COLUMN IF NOT EXISTS last_year  INTEGER;

CREATE INDEX IF NOT EXISTS idx_car_model_groups_source
  ON car_model_groups (source);

COMMENT ON COLUMN car_model_groups.source
  IS 'Data source that created this group: import-catalog, open_vehicle_db, manual, etc.';
COMMENT ON COLUMN car_model_groups.first_year
  IS 'Earliest model year for this model line (from Open Vehicle DB or other source).';
COMMENT ON COLUMN car_model_groups.last_year
  IS 'Latest model year for this model line (from Open Vehicle DB or other source).';

-- ── 2. catalog_model_sources: extend source CHECK ────────────────────────────
-- PostgreSQL requires DROP + ADD to modify a CHECK constraint.
ALTER TABLE catalog_model_sources
  DROP CONSTRAINT IF EXISTS catalog_model_sources_source_check;

ALTER TABLE catalog_model_sources
  ADD CONSTRAINT catalog_model_sources_source_check
  CHECK (source IN ('vpic', 'carquery', 'wikidata', 'manual', 'open_vehicle_db'));

COMMENT ON COLUMN catalog_model_sources.source
  IS 'Data source: vpic (NHTSA), carquery, wikidata, manual, or open_vehicle_db.';
