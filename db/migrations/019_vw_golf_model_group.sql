-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 019: VW Golf model group + variants
--
-- Creates a single "Golf" model group for Volkswagen and inserts sub-variants
-- (e-Golf, Golf, Golf Alltrack, Golf GTE, Golf GTD, Golf GTI, Golf Plus,
--  Golf R, Golf SportWagen) under it.
--
-- Deactivates old duplicate model groups that were previously separate entries.
--
-- Safe to run multiple times (idempotent via WHERE NOT EXISTS).
--
-- VW make_id: 10422ab3-1b11-4dc0-8d4c-f323f47bb6db
-- ─────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  v_make_id  UUID := '10422ab3-1b11-4dc0-8d4c-f323f47bb6db';
  v_group_id UUID;
BEGIN

  -- ── 1. Ensure the "Golf" model group exists ─────────────────────────────────
  INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, 'Golf', 'golf', true, 170, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_groups
    WHERE make_id = v_make_id AND slug = 'golf'
  );

  -- If it already existed, ensure it is active with correct metadata
  UPDATE car_model_groups
  SET is_active  = true,
      sort_order = 170,
      source     = 'manual',
      name       = 'Golf'
  WHERE make_id = v_make_id
    AND slug    = 'golf';

  -- Fetch the group id for use in variant inserts
  SELECT id INTO v_group_id
  FROM car_model_groups
  WHERE make_id = v_make_id AND slug = 'golf';

  -- ── 2. Insert Golf variants (WHERE NOT EXISTS per slug + group) ─────────────

  -- e-Golf
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'e-Golf', 'e-golf', true, 10, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'e-golf'
  );

  -- Golf
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'Golf', 'golf', true, 20, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'golf'
  );

  -- Golf Alltrack
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'Golf Alltrack', 'golf-alltrack', true, 30, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'golf-alltrack'
  );

  -- Golf GTE
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'Golf GTE', 'golf-gte', true, 40, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'golf-gte'
  );

  -- Golf GTD
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'Golf GTD', 'golf-gtd', true, 50, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'golf-gtd'
  );

  -- Golf GTI
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'Golf GTI', 'golf-gti', true, 60, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'golf-gti'
  );

  -- Golf Plus
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'Golf Plus', 'golf-plus', true, 70, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'golf-plus'
  );

  -- Golf R
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'Golf R', 'golf-r', true, 80, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'golf-r'
  );

  -- Golf SportWagen
  INSERT INTO car_model_variants (make_id, group_id, name, slug, is_active, sort_order, source)
  SELECT v_make_id, v_group_id, 'Golf SportWagen', 'golf-sportwagen', true, 90, 'manual'
  WHERE NOT EXISTS (
    SELECT 1 FROM car_model_variants
    WHERE make_id = v_make_id AND group_id = v_group_id AND slug = 'golf-sportwagen'
  );

  -- ── 3. Deactivate old duplicate VW model groups ─────────────────────────────
  --      These were previously separate groups; now they are variants under Golf.
  --      We deactivate (not delete) to preserve referential integrity.
  UPDATE car_model_groups
  SET is_active = false
  WHERE make_id = v_make_id
    AND slug IN (
      'e-golf',
      'golf-alltrack',
      'golf-gte',
      'golf-gtd',
      'golf-gti',
      'golf-plus',
      'golf-r',
      'golf-sportwagen'
    );

END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Verification queries (run manually after applying):
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Active VW model groups
-- SELECT id, name, slug, sort_order, is_active, source
-- FROM car_model_groups
-- WHERE make_id = '10422ab3-1b11-4dc0-8d4c-f323f47bb6db'
--   AND is_active = true
-- ORDER BY sort_order, name;

-- 2. Active Golf variants
-- SELECT v.name, v.slug, v.sort_order, v.is_active, v.source
-- FROM car_model_variants v
-- JOIN car_model_groups g ON g.id = v.group_id
-- WHERE g.make_id = '10422ab3-1b11-4dc0-8d4c-f323f47bb6db'
--   AND g.slug    = 'golf'
--   AND v.is_active = true
-- ORDER BY v.sort_order;
