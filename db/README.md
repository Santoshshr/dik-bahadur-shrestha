# Database Schema & Migrations (Neon PostgreSQL)

## Tables

1. **`schema_migrations`** — Tracks applied SQL migration filenames and SHA-256 checksums so migrations are repeatable and tamper-evident.
2. **`media_assets`** — Registry of all Cloudflare R2 uploaded objects (`id`, `object_key`, `public_url`, `folder`, `mime_type`, `size_bytes`, `created_at`) used for reference-checked safe deletion and orphan cleanup.
3. **`ventures`** — Portfolio ventures (`UUID` PK, partial unique slug index where `deleted_at IS NULL`, `publish_state`, `status`, `featured`, `display_order`, SEO fields, soft delete).
4. **`projects`** — Portfolio projects / case studies (`UUID` PK, optional `venture_id` FK -> `ventures(id) ON DELETE SET NULL`, partial unique slug index, `case_study` JSONB, `publish_state`, soft delete).
5. **`skills`** — Skills & Technologies (`UUID` PK, category check constraint, `image_url`, `display_order`, `featured`, `published`, soft delete).
6. **`site_content`** — Keyed website content (`section_key` PK in `profile`, `home`, `about`, `expertise`, `insights`, `contact` + `payload` JSONB).
7. **`rate_limits`** — Atomic serverless-safe rate limiting table (`key`, `count`, `reset_at`) shared across all Vercel instances.
8. **`admin_mfa_settings`** — Single-row TOTP MFA configuration table prepared for Phase 5.

## Running Migrations (Phase 3+)

Migrations are **never** run automatically at build time or destructively. Run explicitly with:

```bash
node --env-file=.env.local scripts/migrate.mjs
```

Requires `DATABASE_URL_UNPOOLED` (preferred for DDL) or `DATABASE_URL` in `.env.local`.

