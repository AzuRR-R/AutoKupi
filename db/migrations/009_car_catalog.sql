-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 009: Car Catalog (NHTSA vPIC integration)
--
-- Creates tables for car makes, models, model groups, variants,
-- catalog suggestions, and catalog metadata.
--
-- Source: NHTSA vPIC API (https://vpic.nhtsa.dot.gov/api/)
-- Sync: POST /api/admin/catalog/sync (batch, cursor-based)
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. car_makes ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS car_makes (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT        NOT NULL,
  slug       TEXT        NOT NULL,
  source     TEXT        NOT NULL DEFAULT 'vpic',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT car_makes_name_unique UNIQUE (name),
  CONSTRAINT car_makes_slug_unique UNIQUE (slug)
);

CREATE INDEX IF NOT EXISTS idx_car_makes_slug ON car_makes (slug);
CREATE INDEX IF NOT EXISTS idx_car_makes_name ON car_makes (name);

-- ── 2. car_models ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS car_models (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  make_id    UUID        NOT NULL REFERENCES car_makes (id) ON DELETE CASCADE,
  name       TEXT        NOT NULL,
  slug       TEXT        NOT NULL,
  source     TEXT        NOT NULL DEFAULT 'vpic',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT car_models_make_name_unique UNIQUE (make_id, name)
);

CREATE INDEX IF NOT EXISTS idx_car_models_make_id ON car_models (make_id);
CREATE INDEX IF NOT EXISTS idx_car_models_slug    ON car_models (slug);
CREATE INDEX IF NOT EXISTS idx_car_models_name    ON car_models (name);

-- ── 3. car_model_groups ──────────────────────────────────────────────────────
-- Optional grouping layer (e.g. "3 Series" groups 320d, 330i, etc.)
-- Populated manually or via admin approval of suggestions.
CREATE TABLE IF NOT EXISTS car_model_groups (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  make_id    UUID        NOT NULL REFERENCES car_makes (id) ON DELETE CASCADE,
  name       TEXT        NOT NULL,
  slug       TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT car_model_groups_make_name_unique UNIQUE (make_id, name)
);

CREATE INDEX IF NOT EXISTS idx_car_model_groups_make_id ON car_model_groups (make_id);
CREATE INDEX IF NOT EXISTS idx_car_model_groups_slug    ON car_model_groups (slug);

-- ── 4. car_model_variants ────────────────────────────────────────────────────
-- Specific trims/variants (e.g. "320d", "330i xDrive").
-- source='manual' for hand-entered; status='approved'|'pending'.
CREATE TABLE IF NOT EXISTS car_model_variants (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  make_id    UUID        NOT NULL REFERENCES car_makes (id) ON DELETE CASCADE,
  group_id   UUID        REFERENCES car_model_groups (id) ON DELETE SET NULL,
  model_id   UUID        REFERENCES car_models (id) ON DELETE SET NULL,
  name       TEXT        NOT NULL,
  slug       TEXT        NOT NULL,
  source     TEXT        NOT NULL DEFAULT 'manual',
  status     TEXT        NOT NULL DEFAULT 'approved'
               CHECK (status IN ('approved', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT car_model_variants_make_name_unique UNIQUE (make_id, name)
);

CREATE INDEX IF NOT EXISTS idx_car_model_variants_make_id  ON car_model_variants (make_id);
CREATE INDEX IF NOT EXISTS idx_car_model_variants_group_id ON car_model_variants (group_id);
CREATE INDEX IF NOT EXISTS idx_car_model_variants_model_id ON car_model_variants (model_id);
CREATE INDEX IF NOT EXISTS idx_car_model_variants_status   ON car_model_variants (status);

-- ── 5. catalog_suggestions ───────────────────────────────────────────────────
-- User-submitted entries when they can't find their make/model.
CREATE TABLE IF NOT EXISTS catalog_suggestions (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  make_name    TEXT        NOT NULL,
  group_name   TEXT,
  model_name   TEXT,
  variant_name TEXT,
  user_id      UUID        REFERENCES auth.users (id) ON DELETE SET NULL,
  status       TEXT        NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_catalog_suggestions_status  ON catalog_suggestions (status);
CREATE INDEX IF NOT EXISTS idx_catalog_suggestions_user_id ON catalog_suggestions (user_id);

-- ── 6. catalog_meta ──────────────────────────────────────────────────────────
-- Key/value store for sync metadata (e.g. last_synced_at, makes_cache).
CREATE TABLE IF NOT EXISTS catalog_meta (
  key        TEXT        PRIMARY KEY,
  value      TEXT        NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── RLS ──────────────────────────────────────────────────────────────────────

ALTER TABLE car_makes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE car_models          ENABLE ROW LEVEL SECURITY;
ALTER TABLE car_model_groups    ENABLE ROW LEVEL SECURITY;
ALTER TABLE car_model_variants  ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_meta        ENABLE ROW LEVEL SECURITY;

-- Public read: makes
CREATE POLICY "Public can read car_makes"
  ON car_makes FOR SELECT
  USING (true);

-- Public read: models
CREATE POLICY "Public can read car_models"
  ON car_models FOR SELECT
  USING (true);

-- Public read: groups
CREATE POLICY "Public can read car_model_groups"
  ON car_model_groups FOR SELECT
  USING (true);

-- Public read: approved variants only
CREATE POLICY "Public can read approved car_model_variants"
  ON car_model_variants FOR SELECT
  USING (status = 'approved');

-- Authenticated users can insert suggestions
CREATE POLICY "Authenticated users can insert catalog_suggestions"
  ON catalog_suggestions FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Authenticated users can read their own suggestions
CREATE POLICY "Users can read own catalog_suggestions"
  ON catalog_suggestions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Authenticated users (admin) can read all suggestions
CREATE POLICY "Authenticated users can read all catalog_suggestions"
  ON catalog_suggestions FOR SELECT
  TO authenticated
  USING (true);

-- Authenticated users (admin) can update suggestions (approve/reject)
CREATE POLICY "Authenticated users can update catalog_suggestions"
  ON catalog_suggestions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- catalog_meta: only service role (no anon/user access needed)
-- Service role bypasses RLS entirely, so no explicit policy needed.
-- Add a safety deny-all for anon:
CREATE POLICY "No public access to catalog_meta"
  ON catalog_meta FOR SELECT
  USING (false);

-- ── Comments ─────────────────────────────────────────────────────────────────
COMMENT ON TABLE car_makes           IS 'Car manufacturer brands synced from NHTSA vPIC API';
COMMENT ON TABLE car_models          IS 'Car models per make, synced from NHTSA vPIC API';
COMMENT ON TABLE car_model_groups    IS 'Optional model line grouping (e.g. BMW 3 Series). Manual/admin-managed.';
COMMENT ON TABLE car_model_variants  IS 'Specific trims/variants (e.g. 320d, 330i). Manual entry, admin-approved.';
COMMENT ON TABLE catalog_suggestions IS 'User-submitted make/model/variant suggestions when not found in catalog.';
COMMENT ON TABLE catalog_meta        IS 'Key-value metadata for catalog sync state (last_synced_at, etc.)';
