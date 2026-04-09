-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 008: Extend instagram_publish_logs stage values
--
-- Adds two new stage values to support container readiness polling and
-- publish retry logging (fixes "Media ID is not available" reliability issue).
--
-- New stages:
--   container_status_poll — records the result of polling container status_code
--                           before calling publishContainer
--   publish_retry         — records each transient-error retry attempt on
--                           publishContainer (attempt number, error message)
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE instagram_publish_logs
  DROP CONSTRAINT IF EXISTS instagram_publish_logs_stage_check;

ALTER TABLE instagram_publish_logs
  ADD CONSTRAINT instagram_publish_logs_stage_check
  CHECK (stage IN (
    'create_container',
    'publish_container',
    'container_status_poll',
    'publish_retry'
  ));
