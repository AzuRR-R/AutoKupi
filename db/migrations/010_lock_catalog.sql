-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 010: Lock Car Catalog (read-only, local seed)
--
-- Changes:
--   1. Add is_active to car_makes (filter inactive makes from public reads)
--   2. Add sort_order to car_model_groups and car_model_variants (seed ordering)
--   3. Replace car_makes SELECT policy to only return is_active=true rows
--   4. Drop INSERT/UPDATE policies on catalog_suggestions (disable user suggestions)
--
-- NOTE: Does NOT delete existing data or drop tables.
-- Service role bypasses RLS — seed imports still work without any trigger.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Schema additions ───────────────────────────────────────────────────────

-- is_active flag on car_makes (default true — existing rows stay visible)
ALTER TABLE car_makes
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- sort_order on car_model_groups (for UI ordering within a make)
ALTER TABLE car_model_groups
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;

-- sort_order on car_model_variants (for UI ordering within a group)
ALTER TABLE car_model_variants
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;

-- Indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_car_makes_is_active
  ON car_makes (is_active);

CREATE INDEX IF NOT EXISTS idx_car_model_groups_sort_order
  ON car_model_groups (make_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_car_model_variants_sort_order
  ON car_model_variants (group_id, sort_order);

-- ── 2. RLS: car_makes — only return active makes ──────────────────────────────

-- Drop the old unrestricted policy
DROP POLICY IF EXISTS "Public can read car_makes" ON car_makes;

-- New policy: only active makes are visible to anon/auth
CREATE POLICY "Public can read active car_makes"
  ON car_makes FOR SELECT
  USING (is_active = true);

-- ── 3. RLS: catalog_suggestions — disable user writes ────────────────────────
-- Keep the table and existing data intact; just remove write access.
-- Admin (service role) can still manage suggestions directly.

DROP POLICY IF EXISTS "Authenticated users can insert catalog_suggestions"
  ON catalog_suggestions;

DROP POLICY IF EXISTS "Authenticated users can update catalog_suggestions"
  ON catalog_suggestions;

-- ── Comments ──────────────────────────────────────────────────────────────────
COMMENT ON COLUMN car_makes.is_active
  IS 'When false, make is hidden from public catalog (soft-delete / deactivate).';

COMMENT ON COLUMN car_model_groups.sort_order
  IS 'Display order within a make. Lower = first. Populated by import-catalog-seed script.';

COMMENT ON COLUMN car_model_variants.sort_order
  IS 'Display order within a group. Lower = first. Populated by import-catalog-seed script.';
