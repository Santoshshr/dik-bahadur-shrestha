-- 0003_mfa_replay_protection.sql
-- Additive, non-destructive migration for TOTP single-use replay protection.
-- Do NOT execute automatically; apply explicitly with scripts/migrate.mjs.

ALTER TABLE admin_mfa_settings
  ADD COLUMN IF NOT EXISTS last_totp_step BIGINT NULL;

