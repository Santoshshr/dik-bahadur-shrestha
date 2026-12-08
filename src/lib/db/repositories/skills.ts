import type { ManagedSkill, SkillCategory } from "../../../types/skill";
import { dbQuery, withTransaction } from "../../db";

interface SkillRow {
  id: string;
  name: string;
  category: SkillCategory;
  description: string;
  image_url: string;
  display_order: number;
  featured: boolean;
  published: boolean;
  created_at: Date | string;
  updated_at: Date | string;
  deleted_at: Date | string | null;
}

function toIso(val: Date | string | null): string | null {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : String(val);
}

function mapRow(row: SkillRow): ManagedSkill {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    imageUrl: row.image_url,
    displayOrder: row.display_order,
    featured: row.featured,
    published: row.published,
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    updatedAt: toIso(row.updated_at) ?? new Date().toISOString(),
    deletedAt: toIso(row.deleted_at),
  };
}

export async function dbGetAllAdminSkills(): Promise<ManagedSkill[]> {
  const res = await dbQuery<SkillRow>(
    `SELECT * FROM skills
     WHERE deleted_at IS NULL
     ORDER BY display_order ASC, created_at ASC`
  );
  return res.rows.map(mapRow);
}

export async function dbGetPublishedSkills(): Promise<ManagedSkill[]> {
  const res = await dbQuery<SkillRow>(
    `SELECT * FROM skills
     WHERE deleted_at IS NULL AND published = TRUE
     ORDER BY display_order ASC, created_at ASC`
  );
  return res.rows.map(mapRow);
}

export async function dbGetSkillById(id: string): Promise<ManagedSkill | undefined> {
  const res = await dbQuery<SkillRow>(
    "SELECT * FROM skills WHERE id = $1 AND deleted_at IS NULL LIMIT 1",
    [id]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : undefined;
}

export async function dbCreateSkill(
  payload: Omit<ManagedSkill, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<ManagedSkill> {
  const res = await dbQuery<SkillRow>(
    `INSERT INTO skills (
      name, category, description, image_url, display_order, featured, published
    ) VALUES ($1,$2,$3,$4,$5,$6,$7)
    RETURNING *`,
    [
      payload.name,
      payload.category,
      payload.description,
      payload.imageUrl,
      payload.displayOrder,
      payload.featured,
      payload.published,
    ]
  );
  return mapRow(res.rows[0]);
}

export async function dbUpdateSkill(
  id: string,
  payload: Omit<ManagedSkill, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<ManagedSkill | null> {
  const res = await dbQuery<SkillRow>(
    `UPDATE skills SET
      name = $2, category = $3, description = $4, image_url = $5,
      display_order = $6, featured = $7, published = $8
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING *`,
    [
      id,
      payload.name,
      payload.category,
      payload.description,
      payload.imageUrl,
      payload.displayOrder,
      payload.featured,
      payload.published,
    ]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : null;
}

export async function dbSoftDeleteSkill(id: string): Promise<boolean> {
  const res = await dbQuery<{ id: string }>(
    `UPDATE skills
     SET published = FALSE, deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING id`,
    [id]
  );
  return Boolean(res.rows[0]);
}

export async function dbReorderSkills(orderedIds: string[]): Promise<ManagedSkill[]> {
  return withTransaction(async (client) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await client.query(
        "UPDATE skills SET display_order = $2 WHERE id = $1 AND deleted_at IS NULL",
        [orderedIds[i], i + 1]
      );
    }
    const res = await client.query<SkillRow>(
      `SELECT * FROM skills
       WHERE deleted_at IS NULL
       ORDER BY display_order ASC, created_at ASC`
    );
    return res.rows.map(mapRow);
  });
}
