-- 0001_initial.sql
-- Production schema for Santosh Shrestha Personal Portfolio (Neon PostgreSQL)
-- Non-destructive, repeatable migration using IF NOT EXISTS guards.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Migration tracking table
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  checksum TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Media assets registry (tracks Cloudflare R2 objects for safe reference-checked deletion)
CREATE TABLE IF NOT EXISTS media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  object_key TEXT NOT NULL UNIQUE,
  public_url TEXT NOT NULL UNIQUE,
  folder TEXT NOT NULL DEFAULT 'media',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_assets_folder ON media_assets (folder);
CREATE INDEX IF NOT EXISTS idx_media_assets_created_at ON media_assets (created_at DESC);

-- 3. Ventures
CREATE TABLE IF NOT EXISTS ventures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  logo_url TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT NOT NULL DEFAULT '',
  gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  industry TEXT NOT NULL,
  short_description TEXT NOT NULL,
  full_description TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL,
  business_model TEXT NOT NULL DEFAULT '',
  website_url TEXT NOT NULL DEFAULT '',
  social_urls JSONB NOT NULL DEFAULT '{}'::jsonb,
  technology_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
  start_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'In Development' CHECK (
    status IN (
      'Idea',
      'In Development',
      'Active',
      'Temporarily Closed',
      'Discontinued',
      'Archived'
    )
  ),
  publish_state TEXT NOT NULL DEFAULT 'draft' CHECK (
    publish_state IN ('draft', 'published', 'archived')
  ),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order >= 0),
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  og_image_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ventures_active_slug
  ON ventures (slug)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_ventures_publish_order
  ON ventures (publish_state, display_order ASC)
  WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS trg_ventures_updated_at ON ventures;
CREATE TRIGGER trg_ventures_updated_at
  BEFORE UPDATE ON ventures
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_timestamp();

-- 4. Projects / Work (optional FK to ventures)
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venture_id UUID NULL REFERENCES ventures(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  category TEXT NOT NULL,
  classification TEXT NOT NULL DEFAULT 'Personal Venture' CHECK (
    classification IN ('Personal Venture', 'Client Project')
  ),
  short_description TEXT NOT NULL,
  full_description TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL,
  technologies JSONB NOT NULL DEFAULT '[]'::jsonb,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  case_study JSONB NOT NULL DEFAULT '{}'::jsonb,
  project_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'In Development',
  publish_state TEXT NOT NULL DEFAULT 'draft' CHECK (
    publish_state IN ('draft', 'published', 'archived')
  ),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order >= 0),
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  og_image_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_active_slug
  ON projects (slug)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_projects_venture_id
  ON projects (venture_id)
  WHERE venture_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_projects_publish_order
  ON projects (publish_state, display_order ASC)
  WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_timestamp();

-- 5. Skills & Technologies
CREATE TABLE IF NOT EXISTS skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'Business & Entrepreneurship',
      'Web Development',
      'Database & Backend',
      'E-commerce & Digital Business',
      'Tools & Platforms'
    )
  ),
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order >= 0),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_skills_published_order
  ON skills (published, category, display_order ASC)
  WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS trg_skills_updated_at ON skills;
CREATE TRIGGER trg_skills_updated_at
  BEFORE UPDATE ON skills
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_timestamp();

-- 6. Website Content (keyed by section: profile, home, about, expertise, insights, contact)
CREATE TABLE IF NOT EXISTS site_content (
  section_key TEXT PRIMARY KEY CHECK (
    section_key IN ('profile', 'home', 'about', 'expertise', 'insights', 'contact')
  ),
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_site_content_updated_at ON site_content;
CREATE TRIGGER trg_site_content_updated_at
  BEFORE UPDATE ON site_content
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_timestamp();

-- 7. Serverless-safe atomic rate limiting
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1 CHECK (count >= 0),
  reset_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON rate_limits (reset_at);

-- 8. Admin TOTP MFA preparation (single-admin configuration, activated in Phase 5)
CREATE TABLE IF NOT EXISTS admin_mfa_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  encrypted_secret TEXT NULL,
  recovery_code_hashes JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_admin_mfa_updated_at ON admin_mfa_settings;
CREATE TRIGGER trg_admin_mfa_updated_at
  BEFORE UPDATE ON admin_mfa_settings
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_timestamp();

