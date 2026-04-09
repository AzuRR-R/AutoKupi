-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 007: Facebook Integration
-- Extends platform_integrations to support Facebook Page autopost tokens.
--
-- Changes:
--   1. Relax provider CHECK to allow 'facebook' alongside 'instagram'.
--   2. Make ig_user_id nullable — Facebook integrations do not have an IG user ID.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Extend provider CHECK constraint ──────────────────────────────────────
-- Drop the existing constraint (named by Postgres convention) and replace it.
ALTER TABLE platform_integrations
  DROP CONSTRAINT IF EXISTS platform_integrations_provider_check;

ALTER TABLE platform_integrations
  ADD CONSTRAINT platform_integrations_provider_check
  CHECK (provider IN ('instagram', 'facebook'));

-- ── 2. Make ig_user_id nullable ───────────────────────────────────────────────
-- Instagram integrations still populate this column.
-- Facebook integrations store NULL here.
ALTER TABLE platform_integrations
  ALTER COLUMN ig_user_id DROP NOT NULL;

COMMENT ON COLUMN platform_integrations.ig_user_id IS
  'Instagram Business Account user ID — populated for provider=instagram, NULL for provider=facebook';

COMMENT ON COLUMN platform_integrations.access_token IS
  'Long-lived Page access token (provider=facebook) or long-lived user token (provider=instagram) — never expose to client';
