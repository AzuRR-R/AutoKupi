-- ============================================================
-- Migration 020: Extend profiles for /my dashboard persistence
-- ============================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS show_phone_on_listing BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS allow_direct_contact BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS email_notifications BOOLEAN NOT NULL DEFAULT true;
