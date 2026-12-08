import type {
  ManagedProject,
  ManagedProjectCaseStudy,
  ManagedProjectPublishState,
} from "../../../types/project";
import { dbQuery, withTransaction } from "../../db";

interface ProjectRow {
  id: string;
  venture_id: string | null;
  name: string;
  slug: string;
  category: string;
  classification: "Personal Venture" | "Client Project";
  short_description: string;
  full_description: string;
  role: string;
  technologies: string[];
  images: string[];
  case_study: ManagedProjectCaseStudy;
  project_url: string;
  status: string;
  publish_state: ManagedProjectPublishState;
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

function mapRow(row: ProjectRow): ManagedProject {
  return {
    id: row.id,
    ventureId: row.venture_id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    classification: row.classification,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    role: row.role,
    technologies: Array.isArray(row.technologies) ? row.technologies : [],
    images: Array.isArray(row.images) ? row.images : [],
    caseStudy: row.case_study ?? {},
    projectUrl: row.project_url,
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

export async function dbGetAllAdminProjects(): Promise<ManagedProject[]> {
  const res = await dbQuery<ProjectRow>(
    `SELECT * FROM projects
     WHERE deleted_at IS NULL
     ORDER BY display_order ASC, created_at ASC`
  );
  return res.rows.map(mapRow);
}

export async function dbGetPublishedProjects(): Promise<ManagedProject[]> {
  const res = await dbQuery<ProjectRow>(
    `SELECT * FROM projects
     WHERE deleted_at IS NULL AND publish_state = 'published'
     ORDER BY display_order ASC, created_at ASC`
  );
  return res.rows.map(mapRow);
}

export async function dbGetProjectBySlug(
  slug: string,
  options: { includeUnpublished?: boolean } = {}
): Promise<ManagedProject | undefined> {
  const sql = options.includeUnpublished
    ? "SELECT * FROM projects WHERE slug = $1 AND deleted_at IS NULL LIMIT 1"
    : "SELECT * FROM projects WHERE slug = $1 AND deleted_at IS NULL AND publish_state = 'published' LIMIT 1";
  const res = await dbQuery<ProjectRow>(sql, [slug]);
  return res.rows[0] ? mapRow(res.rows[0]) : undefined;
}

export async function dbCreateProject(
  payload: Omit<ManagedProject, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<ManagedProject> {
  const res = await dbQuery<ProjectRow>(
    `INSERT INTO projects (
      venture_id, name, slug, category, classification,
      short_description, full_description, role, technologies, images,
      case_study, project_url, status, publish_state, featured,
      display_order, seo_title, seo_description, og_image_url
    ) VALUES (
      $1,$2,$3,$4,$5,
      $6,$7,$8,$9::jsonb,$10::jsonb,
      $11::jsonb,$12,$13,$14,$15,
      $16,$17,$18,$19
    ) RETURNING *`,
    [
      payload.ventureId ?? null,
      payload.name,
      payload.slug,
      payload.category,
      payload.classification,
      payload.shortDescription,
      payload.fullDescription ?? "",
      payload.role,
      JSON.stringify(payload.technologies ?? []),
      JSON.stringify(payload.images ?? []),
      JSON.stringify(payload.caseStudy ?? {}),
      payload.projectUrl ?? "",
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

export async function dbUpdateProject(
  id: string,
  payload: Omit<ManagedProject, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<ManagedProject | null> {
  const res = await dbQuery<ProjectRow>(
    `UPDATE projects SET
      venture_id = $2, name = $3, slug = $4, category = $5,
      classification = $6, short_description = $7, full_description = $8,
      role = $9, technologies = $10::jsonb, images = $11::jsonb,
      case_study = $12::jsonb, project_url = $13, status = $14,
      publish_state = $15, featured = $16, display_order = $17,
      seo_title = $18, seo_description = $19, og_image_url = $20
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING *`,
    [
      id,
      payload.ventureId ?? null,
      payload.name,
      payload.slug,
      payload.category,
      payload.classification,
      payload.shortDescription,
      payload.fullDescription ?? "",
      payload.role,
      JSON.stringify(payload.technologies ?? []),
      JSON.stringify(payload.images ?? []),
      JSON.stringify(payload.caseStudy ?? {}),
      payload.projectUrl ?? "",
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

export async function dbSoftDeleteProject(id: string): Promise<string | null> {
  const res = await dbQuery<{ slug: string }>(
    `UPDATE projects
     SET publish_state = 'archived', deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING slug`,
    [id]
  );
  return res.rows[0]?.slug ?? null;
}

export async function dbReorderProjects(orderedIds: string[]): Promise<ManagedProject[]> {
  return withTransaction(async (client) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await client.query(
        "UPDATE projects SET display_order = $2 WHERE id = $1 AND deleted_at IS NULL",
        [orderedIds[i], i + 1]
      );
    }
    const res = await client.query<ProjectRow>(
      `SELECT * FROM projects
       WHERE deleted_at IS NULL
       ORDER BY display_order ASC, created_at ASC`
    );
    return res.rows.map(mapRow);
  });
}
