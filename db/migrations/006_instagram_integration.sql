-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 006: Instagram Integration
-- Tables: platform_integrations, instagram_publish_jobs, instagram_publish_logs
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. platform_integrations ─────────────────────────────────────────────────
-- Stores OAuth credentials for the single central Instagram/Meta account.
-- NO RLS policies → only accessible via service_role key (never exposed to client).

CREATE TABLE IF NOT EXISTS platform_integrations (
  id                UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider          TEXT        NOT NULL CHECK (provider IN ('instagram')),
  page_id           TEXT        NOT NULL,
  ig_user_id        TEXT        NOT NULL,
  access_token      TEXT        NOT NULL,   -- long-lived token; server-only
  token_expires_at  TIMESTAMPTZ NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider)             -- only one Instagram integration at a time
);

ALTER TABLE platform_integrations ENABLE ROW LEVEL SECURITY;
-- Intentionally no policies: service_role bypasses RLS; anon/authenticated cannot read.

DROP TRIGGER IF EXISTS update_platform_integrations_updated_at ON platform_integrations;
CREATE TRIGGER update_platform_integrations_updated_at
  BEFORE UPDATE ON platform_integrations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE  platform_integrations              IS 'OAuth credentials for social platform integrations (admin-only, service-role access)';
COMMENT ON COLUMN platform_integrations.access_token IS 'Long-lived Meta access token — never expose to client';

-- ── 2. instagram_publish_jobs ─────────────────────────────────────────────────
-- Job queue: one row per car, idempotent via UNIQUE(car_id).

CREATE TABLE IF NOT EXISTS instagram_publish_jobs (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  car_id          UUID        NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  status          TEXT        NOT NULL DEFAULT 'queued'
                              CHECK (status IN ('queued', 'processing', 'published', 'failed')),
  attempt_count   INTEGER     NOT NULL DEFAULT 0,
  last_error      TEXT        NULL,
  ig_media_id     TEXT        NULL,
  ig_permalink    TEXT        NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_attempt_at TIMESTAMPTZ NULL,
  UNIQUE (car_id)
);

ALTER TABLE instagram_publish_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users have full access to instagram_publish_jobs"
  ON instagram_publish_jobs FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE INDEX IF NOT EXISTS idx_ig_jobs_status     ON instagram_publish_jobs (status);
CREATE INDEX IF NOT EXISTS idx_ig_jobs_car_id     ON instagram_publish_jobs (car_id);
CREATE INDEX IF NOT EXISTS idx_ig_jobs_created_at ON instagram_publish_jobs (created_at ASC);

DROP TRIGGER IF EXISTS update_instagram_publish_jobs_updated_at ON instagram_publish_jobs;
CREATE TRIGGER update_instagram_publish_jobs_updated_at
  BEFORE UPDATE ON instagram_publish_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE instagram_publish_jobs IS 'Job queue for Instagram autopost; one row per car (UNIQUE car_id)';

-- ── 3. instagram_publish_logs ─────────────────────────────────────────────────
-- Detailed per-stage logs for each publish attempt.

CREATE TABLE IF NOT EXISTS instagram_publish_logs (
  id        UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id    UUID        NOT NULL REFERENCES instagram_publish_jobs(id) ON DELETE CASCADE,
  stage     TEXT        NOT NULL CHECK (stage IN ('create_container', 'publish_container')),
  request   JSONB       NULL,   -- sanitised: never includes access_token
  response  JSONB       NULL,
  error     TEXT        NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE instagram_publish_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users have full access to instagram_publish_logs"
  ON instagram_publish_logs FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE INDEX IF NOT EXISTS idx_ig_logs_job_id     ON instagram_publish_logs (job_id);
CREATE INDEX IF NOT EXISTS idx_ig_logs_created_at ON instagram_publish_logs (created_at DESC);

COMMENT ON TABLE instagram_publish_logs IS 'Per-stage logs for Instagram publish attempts (request/response, no tokens)';
