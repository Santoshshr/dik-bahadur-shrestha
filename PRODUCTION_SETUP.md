# Production Infrastructure Setup Guide

This guide covers configuring **Neon PostgreSQL**, **Cloudflare R2**, **Resend**, **Admin Auth + TOTP MFA**, and **Vercel** for the portfolio.

---

## 1. Neon PostgreSQL Setup

1. Create a project at [neon.tech](https://neon.tech) (choose a region close to your Vercel function region, e.g., `us-east-1` / `iad1`).
2. Open **Connection Details** and copy both strings:
   - **Pooled connection** (`-pooler` hostname) → set as `DATABASE_URL`
   - **Direct connection** (no `-pooler`) → set as `DATABASE_URL_UNPOOLED`
3. Apply the versioned schema migration locally against Neon:
   ```bash
   node --env-file=.env.local scripts/migrate.mjs
   ```

---

## 2. Cloudflare R2 Media Storage Setup

1. In Cloudflare Dashboard → **R2 Object Storage**, create a bucket (e.g., `portfolio-media`).
2. Enable public read delivery on the bucket:
   - Recommended: attach a custom domain (e.g., `https://media.yourdomain.com`) under **Bucket → Settings → Custom Domains**.
   - Alternatively, enable the `r2.dev` public URL for initial testing.
   - Set that base URL (no trailing slash) as `R2_PUBLIC_URL`.
3. Create a least-privilege API Token under **R2 → Manage R2 API Tokens**:
   - Permission: **Object Read & Write**
   - Scope: **Apply to specific buckets only** → select your bucket (`portfolio-media`)
   - Copy **Account ID** (`R2_ACCOUNT_ID`), **Access Key ID** (`R2_ACCESS_KEY_ID`), and **Secret Access Key** (`R2_SECRET_ACCESS_KEY`).

---

## 3. Admin Authentication & Optional TOTP MFA

1. Generate a salted `scrypt` password hash (never store plaintext passwords in production):
   ```bash
   node -e "const c=require('crypto'),s=c.randomBytes(16).toString('hex'),h=c.scryptSync('YOUR_STRONG_PASSWORD',Buffer.from(s,'hex'),64).toString('hex');console.log('scrypt:'+s+':'+h)"
   ```
   Set the output as `ADMIN_PASSWORD_HASH`.
2. Generate a random 32-byte session signing secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Set the output as `ADMIN_SESSION_SECRET`.
3. *(Optional, recommended)* Enable Authenticator App 2FA (TOTP):
   - Generate a Base32 secret and add it to Google Authenticator / 1Password:
     ```bash
     node -e "const c=require('crypto');const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';const b=c.randomBytes(20);let bits=0,val=0,out='';for(const x of b){val=(val<<8)|x;bits+=8;while(bits>=5){out+=A[(val>>>(bits-5))&31];bits-=5;}}console.log(out)"
     ```
   - Set as `ADMIN_TOTP_SECRET`. The `/admin` login form will automatically require a 6-digit authenticator code.

---

## 4. Resend Email Setup

1. Create an API key at [resend.com](https://resend.com) and set `RESEND_API_KEY`.
2. Verify your sending domain in Resend and set:
   - `CONTACT_FROM_EMAIL="Portfolio Contact <noreply@yourdomain.com>"`
   - `CONTACT_TO_EMAIL="santosh.shrestha@inocyte.com"`

---

## 5. Run Phase 3 Data & Media Migration

Once Neon and R2 variables are saved in `.env.local`:

```bash
# 1. Apply PostgreSQL schema
node --env-file=.env.local scripts/migrate.mjs

# 2. Preview migration (no writes)
node scripts/migrate-json-to-neon.mjs --dry-run

# 3. Upload local PNGs to R2 and migrate all JSON records into Neon
node --env-file=.env.local scripts/migrate-json-to-neon.mjs
```

Verify row counts and R2 HTTP `200` checks in the output before removing any local JSON files or `public/uploads/ventures/` backups.

---

## 6. Vercel Deployment Checklist

1. In Vercel Project Settings → **Environment Variables** (Production & Preview), add:
   - `NEXT_PUBLIC_SITE_URL`
   - `DATABASE_URL`
   - `DATABASE_URL_UNPOOLED`
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`
   - `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, *(optional)* `ADMIN_TOTP_SECRET`
   - `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`
2. Remove the old plaintext `ADMIN_PASSWORD` variable from Vercel once `ADMIN_PASSWORD_HASH` is set.
3. Deploy to production, then verify:
   - `/` and `/ventures`, `/work`, `/expertise`, `/about`, `/contact`, `/sitemap.xml` render from Neon PostgreSQL.
   - `/admin` login enforces password (+ TOTP if configured) and shows `Database: Neon PostgreSQL`, `Media: Cloudflare R2`, `Email: Resend Active`.
   - Uploading an image in `/admin` stores it in R2 and renders via `R2_PUBLIC_URL`.
   - Draft/archived ventures and projects return `404` when opened logged out.

