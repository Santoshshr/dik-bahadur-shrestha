-- 0004_admin_password_recovery.sql
-- Additive, non-destructive migration for Super Admin password recovery:
--   1. admin_credentials: single-row DB override for active scrypt password_hash
--   2. admin_password_resets: single-use, time-limited SHA-256 hashed reset tokens
-- Do NOT execute automatically; apply explicitly with scripts/migrate.mjs.

CREATE TABLE IF NOT EXISTS admin_credentials (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  password_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_admin_credentials_updated_at ON admin_credentials;
CREATE TRIGGER trg_admin_credentials_updated_at
  BEFORE UPDATE ON admin_credentials
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_timestamp();

CREATE TABLE IF NOT EXISTS admin_password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  requested_ip_hash TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL,
  revoked_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_active
  ON admin_password_resets (token_hash)
  WHERE used_at IS NULL AND revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_expires_at
  ON admin_password_resets (expires_at);

