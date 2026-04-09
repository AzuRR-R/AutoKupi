-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 014: Catalog Model Sources
--
-- Changes:
--   1. Add group_id to car_models (links a generation row to a model_group)
--   2. Add UNIQUE(group_id, name) constraint to car_models
--   3. Create catalog_model_sources table (provenance per model_group × source)
--
-- ROLLBACK:
--   ALTER TABLE car_models DROP COLUMN IF EXISTS group_id;
--   DROP TABLE IF EXISTS catalog_model_sources;
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Add group_id to car_models ────────────────────────────────────────────
ALTER TABLE car_models
  ADD COLUMN IF NOT EXISTS group_id UUID REFERENCES car_model_groups(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_car_models_group_id
  ON car_models (group_id);

COMMENT ON COLUMN car_models.group_id
  IS 'FK to car_model_groups. When set, this row is a generation of that model group (e.g. "1981-2025").';

-- ── 2. UNIQUE(group_id, name) for generation uniqueness ──────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'car_models'
      AND constraint_name = 'car_models_group_name_unique'
  ) THEN
    ALTER TABLE car_models
      ADD CONSTRAINT car_models_group_name_unique UNIQUE (group_id, name);
  END IF;
END $$;

-- ── 3. catalog_model_sources ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS catalog_model_sources (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  model_group_id   UUID        NOT NULL REFERENCES car_model_groups(id) ON DELETE CASCADE,
  source           TEXT        NOT NULL CHECK (source IN ('vpic', 'carquery', 'wikidata', 'manual')),
  first_year       INTEGER,
  last_year        INTEGER,
  raw_payload_hash TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT catalog_model_sources_group_source_unique UNIQUE (model_group_id, source)
);

CREATE INDEX IF NOT EXISTS idx_catalog_model_sources_group_id
  ON catalog_model_sources (model_group_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION update_catalog_model_sources_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_catalog_model_sources_updated_at ON catalog_model_sources;
CREATE TRIGGER trg_catalog_model_sources_updated_at
  BEFORE UPDATE ON catalog_model_sources
  FOR EACH ROW
  EXECUTE FUNCTION update_catalog_model_sources_updated_at();

-- ── 4. RLS ────────────────────────────────────────────────────────────────────
ALTER TABLE catalog_model_sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read catalog_model_sources" ON catalog_model_sources;
CREATE POLICY "Public can read catalog_model_sources"
  ON catalog_model_sources FOR SELECT
  USING (true);

-- ── Comments ──────────────────────────────────────────────────────────────────
COMMENT ON TABLE catalog_model_sources
  IS 'Provenance: which source (vpic/carquery/wikidata) provided data for a model_group, and year range.';
COMMENT ON COLUMN catalog_model_sources.source
  IS 'Data source: vpic (NHTSA), carquery, wikidata, or manual.';
COMMENT ON COLUMN catalog_model_sources.first_year
  IS 'Earliest model year found in this source for this model group.';
COMMENT ON COLUMN catalog_model_sources.last_year
  IS 'Latest model year found in this source for this model group.';
COMMENT ON COLUMN catalog_model_sources.raw_payload_hash
  IS 'SHA-256 hash of the raw API response for deduplication and change detection.';
