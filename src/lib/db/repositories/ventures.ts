import type {
  ManagedVenture,
  VentureDashboardStats,
  VentureOperationalStatus,
  VenturePublishState,
  VentureSocialUrls,
} from "../../../types/venture";
import { dbQuery, withTransaction } from "../../db";

interface VentureRow {
  id: string;
  name: string;
  slug: string;
  logo_url: string;
  cover_image_url: string;
  gallery_images: string[];
  industry: string;
  short_description: string;
  full_description: string;
  role: string;
  business_model: string;
  website_url: string;
  social_urls: VentureSocialUrls;
  technology_stack: string[];
  start_date: string;
  status: VentureOperationalStatus;
  publish_state: VenturePublishState;
  featured: boolean;
  display_order: number;
  seo_title: string;
  seo_description: string;
  og_image_url: string;
  created_at: Date | string;
  updated_at: Date | string;
  deleted_at: Date | string | null;
}

function toIso(val: Date | string | null): string | null {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : String(val);
}

function mapRow(row: VentureRow): ManagedVenture {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    logoUrl: row.logo_url,
    coverImageUrl: row.cover_image_url,
    galleryImages: Array.isArray(row.gallery_images) ? row.gallery_images : [],
    industry: row.industry,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    role: row.role,
    businessModel: row.business_model,
    websiteUrl: row.website_url,
    socialUrls: row.social_urls ?? {},
    technologyStack: Array.isArray(row.technology_stack) ? row.technology_stack : [],
    startDate: row.start_date,
    status: row.status,
    publishState: row.publish_state,
    featured: row.featured,
    displayOrder: row.display_order,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    ogImageUrl: row.og_image_url,
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    updatedAt: toIso(row.updated_at) ?? new Date().toISOString(),
    deletedAt: toIso(row.deleted_at),
  };
}

export async function dbGetAllAdminVentures(): Promise<ManagedVenture[]> {
  const res = await dbQuery<VentureRow>(
    `SELECT * FROM ventures
     WHERE deleted_at IS NULL
     ORDER BY display_order ASC, created_at ASC`
  );
  return res.rows.map(mapRow);
}

export async function dbGetPublishedVentures(): Promise<ManagedVenture[]> {
  const res = await dbQuery<VentureRow>(
    `SELECT * FROM ventures
     WHERE deleted_at IS NULL AND publish_state = 'published'
     ORDER BY display_order ASC, created_at ASC`
  );
  return res.rows.map(mapRow);
}

export async function dbGetVentureById(id: string): Promise<ManagedVenture | undefined> {
  const res = await dbQuery<VentureRow>(
    "SELECT * FROM ventures WHERE id = $1 AND deleted_at IS NULL LIMIT 1",
    [id]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : undefined;
}

export async function dbGetVentureBySlug(
  slug: string,
  options: { includeUnpublished?: boolean } = {}
): Promise<ManagedVenture | undefined> {
  const sql = options.includeUnpublished
    ? "SELECT * FROM ventures WHERE slug = $1 AND deleted_at IS NULL LIMIT 1"
    : "SELECT * FROM ventures WHERE slug = $1 AND deleted_at IS NULL AND publish_state = 'published' LIMIT 1";
  const res = await dbQuery<VentureRow>(sql, [slug]);
  return res.rows[0] ? mapRow(res.rows[0]) : undefined;
}

export async function dbCreateVenture(
  payload: Omit<ManagedVenture, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<ManagedVenture> {
  const res = await dbQuery<VentureRow>(
    `INSERT INTO ventures (
      name, slug, logo_url, cover_image_url, gallery_images,
      industry, short_description, full_description, role, business_model,
      website_url, social_urls, technology_stack, start_date, status,
      publish_state, featured, display_order, seo_title, seo_description, og_image_url
    ) VALUES (
      $1,$2,$3,$4,$5::jsonb,
      $6,$7,$8,$9,$10,
      $11,$12::jsonb,$13::jsonb,$14,$15,
      $16,$17,$18,$19,$20,$21
    ) RETURNING *`,
    [
      payload.name,
      payload.slug,
      payload.logoUrl ?? "",
      payload.coverImageUrl ?? "",
      JSON.stringify(payload.galleryImages ?? []),
      payload.industry,
      payload.shortDescription,
      payload.fullDescription ?? "",
      payload.role,
      payload.businessModel ?? "",
      payload.websiteUrl ?? "",
      JSON.stringify(payload.socialUrls ?? {}),
      JSON.stringify(payload.technologyStack ?? []),
      payload.startDate ?? "",
      payload.status,
      payload.publishState,
      payload.featured,
      payload.displayOrder,
      payload.seoTitle ?? "",
      payload.seoDescription ?? "",
      payload.ogImageUrl ?? "",
    ]
  );
  return mapRow(res.rows[0]);
}

export async function dbUpdateVenture(
  id: string,
  payload: Omit<ManagedVenture, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<ManagedVenture | null> {
  const res = await dbQuery<VentureRow>(
    `UPDATE ventures SET
      name = $2, slug = $3, logo_url = $4, cover_image_url = $5,
      gallery_images = $6::jsonb, industry = $7, short_description = $8,
      full_description = $9, role = $10, business_model = $11,
      website_url = $12, social_urls = $13::jsonb, technology_stack = $14::jsonb,
      start_date = $15, status = $16, publish_state = $17, featured = $18,
      display_order = $19, seo_title = $20, seo_description = $21, og_image_url = $22
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING *`,
    [
      id,
      payload.name,
      payload.slug,
      payload.logoUrl ?? "",
      payload.coverImageUrl ?? "",
      JSON.stringify(payload.galleryImages ?? []),
      payload.industry,
      payload.shortDescription,
      payload.fullDescription ?? "",
      payload.role,
      payload.businessModel ?? "",
      payload.websiteUrl ?? "",
      JSON.stringify(payload.socialUrls ?? {}),
      JSON.stringify(payload.technologyStack ?? []),
      payload.startDate ?? "",
      payload.status,
      payload.publishState,
      payload.featured,
      payload.displayOrder,
      payload.seoTitle ?? "",
      payload.seoDescription ?? "",
      payload.ogImageUrl ?? "",
    ]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : null;
}

export async function dbSoftDeleteVenture(id: string): Promise<string | null> {
  const res = await dbQuery<{ slug: string }>(
    `UPDATE ventures
     SET publish_state = 'archived', deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING slug`,
    [id]
  );
  return res.rows[0]?.slug ?? null;
}

export async function dbReorderVentures(orderedIds: string[]): Promise<ManagedVenture[]> {
  return withTransaction(async (client) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await client.query(
        "UPDATE ventures SET display_order = $2 WHERE id = $1 AND deleted_at IS NULL",
        [orderedIds[i], i + 1]
      );
    }
    const res = await client.query<VentureRow>(
      `SELECT * FROM ventures
       WHERE deleted_at IS NULL
       ORDER BY display_order ASC, created_at ASC`
    );
    return res.rows.map(mapRow);
  });
}

export async function dbGetVentureDashboardStats(): Promise<VentureDashboardStats> {
  const [ventures, projectCountRes] = await Promise.all([
    dbGetAllAdminVentures(),
    dbQuery<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM projects WHERE deleted_at IS NULL"
    ),
  ]);

  const recentUpdates = [...ventures]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5)
    .map((v) => ({
      id: v.id,
      name: v.name,
      slug: v.slug,
      publishState: v.publishState,
      status: v.status,
      updatedAt: v.updatedAt,
    }));

  return {
    totalVentures: ventures.length,
    publishedVentures: ventures.filter((v) => v.publishState === "published").length,
    draftVentures: ventures.filter((v) => v.publishState === "draft").length,
    archivedVentures: ventures.filter((v) => v.publishState === "archived").length,
    totalProjects: Number(projectCountRes.rows[0]?.total ?? 0),
    recentUpdates,
  };
}
