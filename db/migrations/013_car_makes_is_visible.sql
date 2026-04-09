-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 013: Add is_visible to car_makes
--
-- Adds a separate visibility flag for the new NHTSA full-import system.
-- is_visible is independent of is_active (which is used by the old seed system).
--
-- After running this migration, run:
--   npx tsx scripts/nhtsa-full-import.ts
-- to populate car_makes + car_models from NHTSA and set is_visible=true
-- for the 130+ allowlist makes.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Add is_visible column ──────────────────────────────────────────────────
ALTER TABLE car_makes
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT false;

-- ── 2. Index for fast filtering ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_car_makes_is_visible
  ON car_makes (is_visible);

-- ── 3. Composite index for sorted visible makes ───────────────────────────────
CREATE INDEX IF NOT EXISTS idx_car_makes_is_visible_name
  ON car_makes (is_visible, name);

-- ── 4. RLS: allow public read of visible makes ────────────────────────────────
-- The existing "Public can read active car_makes" policy (is_active=true) stays.
-- This new policy adds is_visible=true rows to the readable set.
-- Supabase ORs multiple SELECT policies, so rows with EITHER flag are readable.
-- The /api/makes endpoint additionally filters .eq('is_visible', true) in the query.
-- NOTE: PostgreSQL does NOT support CREATE POLICY IF NOT EXISTS — use DROP first.
DROP POLICY IF EXISTS "Public can read visible car_makes" ON car_makes;
CREATE POLICY "Public can read visible car_makes"
  ON car_makes FOR SELECT
  USING (is_visible = true);

-- ── 5. Comment ────────────────────────────────────────────────────────────────
COMMENT ON COLUMN car_makes.is_visible
  IS 'When true, make is shown in /api/makes. Set by nhtsa-full-import.ts based on ALLOWED_MAKES allowlist.';
