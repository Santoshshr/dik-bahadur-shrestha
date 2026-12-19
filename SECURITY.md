# Security Architecture & Operations Guide

This document defines the production security model, least-privilege database setup, Cloudflare R2 storage controls, backup/recovery procedures, credential rotation, and incident response playbook for Santosh Shrestha's personal portfolio.

---

## 1. Security Architecture Summary

| Layer | Implemented Controls |
| --- | --- |
| **HTTP & CSP** | Next.js 16 `src/proxy.ts` issues per-request cryptographic nonces (`x-nonce`) and a strict `Content-Security-Policy` (`script-src 'self' 'nonce-...' 'strict-dynamic'`, `object-src 'none'`, `frame-ancestors 'none'`). `poweredByHeader: false` disables `X-Powered-By`. Zero `dangerouslySetInnerHTML` usage. |
| **Admin Auth & Sessions** | Single-admin access (no public registration). Production requires `scrypt` `ADMIN_PASSWORD_HASH` + separate 32+ char `ADMIN_SESSION_SECRET` + `DATABASE_URL` (plaintext password fallback disabled in production). Optional TOTP MFA (`ADMIN_TOTP_SECRET`). Sessions use 256-bit random tokens; only SHA-256 `token_hash` is persisted in PostgreSQL `admin_sessions`. Enforces 60-minute idle timeout, 24-hour absolute lifetime, login token rotation, immediate logout revocation, and automatic invalidation on credential/secret rotation via `credential_fingerprint`. |
| **API & CSRF Protection** | Strict `Origin`/`Referer` same-origin validation on all state-changing admin routes. Strict `Content-Type: application/json` (`415`) and body-size caps (4 KB login/media delete, 16 KB contact, 100 KB admin CRUD, `413`). Distributed atomic PostgreSQL rate limiting (`rate_limits`) across login, contact form, and public read APIs with `Retry-After`. Public APIs serialize through explicit DTOs stripping soft-delete/internal fields. |
| **Audit Logging** | `security_audit_logs` records auth events, access denials, CSRF blocks, content/entity mutations, media uploads/deletes/cleanups, and contact rate-limit/submission outcomes. Secrets, tokens, passwords, and message contents are automatically redacted; IPs are stored as HMAC-SHA-256 hashes. |
| **Media Storage (R2)** | Server-side uploads only. Validates magic bytes (PNG/JPEG/WebP only — SVG blocked), MIME type, file size cap, folder allowlist, and UUID object keys. Sets explicit `Content-Type`, `Content-Disposition: inline`, and `Cache-Control: public, max-age=31536000, immutable`. Deletion is reference-checked against `ventures`, `projects`, `skills`, and `site_content`. |

---

## 2. Least-Privilege Neon PostgreSQL Setup

Never run the production Next.js runtime with the Neon database owner / superuser role. Use **two separate roles**:

1. **Migration / Owner Role** (used **only** when manually running `node scripts/migrate.mjs` or emergency maintenance).
2. **Application Runtime Role (`portfolio_app`)** (used in Vercel `DATABASE_URL` at runtime):
   - No `SUPERUSER`, `CREATEDB`, `CREATEROLE`, or DDL (`CREATE`/`ALTER`/`DROP`) permissions.
   - Read-only on `schema_migrations`.
   - **`INSERT` and `SELECT` ONLY on `security_audit_logs`** (`UPDATE` and `DELETE` revoked) to enforce database-level append-only immutability.

### Least-Privilege SQL (Run as Neon Owner after Applying Migrations)

Replace `<STRONG_RANDOM_PASSWORD>` with a 32+ character generated password before running in the Neon SQL Editor:

```sql
-- 1. Create dedicated non-privileged runtime role
CREATE ROLE portfolio_app WITH LOGIN PASSWORD '<STRONG_RANDOM_PASSWORD>'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;

-- 2. Allow connecting to the database and using public schema (no CREATE)
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO portfolio_app;

-- 3. Content & entity tables (soft-delete model; no TRUNCATE/REFERENCES/TRIGGER)
GRANT SELECT, INSERT, UPDATE ON TABLE
  ventures,
  projects,
  skills,
  site_content,
  admin_mfa_settings,
  admin_credentials,
  admin_password_resets
TO portfolio_app;

-- 4. Runtime tables that require cleanup/deletion of expired/removed records
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  media_assets,
  rate_limits,
  admin_sessions
TO portfolio_app;

-- 5. Append-only security audit log (DB-enforced immutability)
REVOKE ALL ON TABLE security_audit_logs FROM portfolio_app;
GRANT SELECT, INSERT ON TABLE security_audit_logs TO portfolio_app;

-- 6. Migration metadata (read-only for runtime)
REVOKE ALL ON TABLE schema_migrations FROM portfolio_app;
GRANT SELECT ON TABLE schema_migrations TO portfolio_app;
```

### Connection String Security
- Always enforce TLS in `DATABASE_URL`: `?sslmode=require` (or `sslmode=verify-full` where CA bundle is pinned).
- Store `DATABASE_URL` exclusively in Vercel Environment Variables (Production/Preview scoped as appropriate). Never commit `.env*` files.

---

## 3. Row-Level Security (RLS) Guidance

- **Current Architecture:** All database queries execute strictly server-side inside Next.js Node.js Route Handlers and Server Components using parameterized queries (`$1`, `$2`, ...) under a single-tenant portfolio model. No browser client connects directly to PostgreSQL (no PostgREST / Neon Data API exposed).
- **Primary Defense:** Role separation (`portfolio_app`), strict server-side `isAdminAuthenticated()` checks, parameterized SQL, and public DTO projection.
- **When to Enable RLS:** If direct client-side database access (e.g., Neon Data API / PostgREST) or multi-user tenant roles are ever introduced, enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` on all tables and define explicit `CREATE POLICY` rules before exposing any endpoint.

---

## 4. Cloudflare R2 Security Hardening

1. **Scoped API Token:** Create a dedicated R2 API token with **Object Read & Write** permissions restricted **only** to the portfolio bucket. Never grant Account Admin or multi-bucket permissions.
2. **Public Delivery & Response Headers:**
   - Serve uploaded images via a dedicated public custom domain (e.g., `media.yourdomain.com`) connected to the R2 bucket.
   - Add a Cloudflare **Response Header Transform Rule** on the R2 public domain to enforce:
     - `X-Content-Type-Options: nosniff`
     - `Content-Security-Policy: default-src 'none'; sandbox`
   - Application uploads already set `Content-Type` (verified from file magic bytes) and `Content-Disposition: inline`.
3. **Upload & Deletion Guardrails:**
   - Only PNG, JPEG, and WebP signatures are accepted (SVG and active content are rejected to prevent stored XSS).
   - File size is capped (`R2_MAX_UPLOAD_MB`, default 5 MB, hard max 20 MB).
   - Object keys are strictly UUID-generated under an allowlisted folder (`ventures`, `projects`, `skills`, `profile`, `media`).
   - Media deletion checks all database references before calling `DeleteObjectCommand`; unused objects can be reviewed and cleaned from `/admin`.

---

## 5. Backups, Point-in-Time Recovery (PITR) & Restoration

### Backup Layers
1. **Neon Point-in-Time Recovery (PITR):** Neon retains WAL history for instant branch-based point-in-time recovery (configure retention according to your Neon plan).
2. **Scheduled Logical Backups (`pg_dump`):** Periodically export encrypted backups outside Neon:
   ```bash
   pg_dump "$MIGRATION_DATABASE_URL" --format=custom --no-owner --no-privileges \
     | openssl enc -aes-256-cbc -pbkdf2 -salt -out "portfolio-$(date +%F).dump.enc"
   ```
3. **R2 Media Versioning / Sync:** Periodically mirror the R2 bucket to an offline/secondary encrypted archive using `rclone sync` with a read-only token.

### Verified Restoration Procedure
1. **Never restore directly over production.** First create a Neon recovery branch at the target timestamp (or restore `pg_dump` into a staging Neon branch).
2. Run read-only verification queries on the restored branch:
   - Row counts for `ventures`, `projects`, `skills`, `site_content`, `media_assets`.
   - Confirm `schema_migrations` matches the deployed application version.
3. Point a Preview deployment to the recovery branch and smoke-test `/`, `/ventures`, `/work`, `/expertise`, and `/admin`.
4. Only after verification, promote or restore to production and revoke all existing `admin_sessions` (`UPDATE admin_sessions SET revoked_at = NOW() WHERE revoked_at IS NULL;`).

---

## 6. Secret Management & Credential Rotation

- **Zero Secrets in Git:** Keep `.env`, `.env.local`, `.env.*.local`, and `backups/` in `.gitignore`.
- **Rotating Admin Credentials:**
  1. Generate a new scrypt hash (`node scripts/hash-admin-password.mjs`) and/or a new 32+ byte hex `ADMIN_SESSION_SECRET`.
  2. Update `ADMIN_PASSWORD_HASH` and/or `ADMIN_SESSION_SECRET` in Vercel Environment Variables and redeploy.
  3. Because every row in `admin_sessions` stores `credential_fingerprint`, rotating either secret **immediately invalidates all active admin sessions** on the next request.
- **Rotating Infrastructure Keys (`DATABASE_URL`, `R2_*`, `RESEND_API_KEY`):**
  1. Provision the replacement credential in Neon / Cloudflare / Resend.
  2. Update the variable in Vercel and redeploy.
  3. Verify the live site, then revoke the old credential.

---

## 7. Incident Response Playbook

1. **Detect & Triage:**
   - Review `/admin` → **Security Log** (or query `security_audit_logs` directly) for spikes in `admin_login_failed`, `admin_login_rate_limited`, `admin_access_denied`, `admin_csrf_blocked`, or unexpected CRUD/media events.
2. **Contain Immediately:**
   - Rotate `ADMIN_SESSION_SECRET` and `ADMIN_PASSWORD_HASH` in Vercel and redeploy (instantly invalidates all sessions).
   - If DB or R2 credentials are suspected compromised, rotate the Neon `portfolio_app` password and revoke/replace the R2 API token.
   - Enable Vercel Attack Challenge Mode or WAF IP blocks if experiencing active abuse.
3. **Investigate:**
   - Export `security_audit_logs` and Vercel runtime logs for the incident window.
   - Inspect `ventures`, `projects`, `skills`, `site_content`, and `media_assets` for unauthorized edits.
4. **Recover:**
   - Restore clean state from Neon PITR if data integrity was affected.
   - Remove any unauthorized R2 objects via orphan cleanup or bucket audit.
5. **Post-Incident:**
   - Rotate `ADMIN_TOTP_SECRET` if MFA device/seed exposure is suspected.
   - Document root cause and tighten rate limits or WAF rules as needed.