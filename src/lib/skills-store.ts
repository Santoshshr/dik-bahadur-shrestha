import crypto from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_SKILL_IMAGE_BY_CATEGORY,
  SKILL_CATEGORIES,
  type ManagedSkill,
  type SkillCategory,
} from "../types/skill";
import { sanitizeSafeUrl } from "./ventures-store";
import { DatabaseError, isDatabaseConfigured } from "./db";
import { isProductionEnvironment } from "./server-env";
import {
  dbCreateSkill,
  dbGetAllAdminSkills,
  dbGetPublishedSkills,
  dbGetSkillById,
  dbReorderSkills,
  dbSoftDeleteSkill,
  dbUpdateSkill,
} from "./db/repositories/skills";

const STORE_PATH = path.join(process.cwd(), "src", "data", "skills-store.json");
const VALID_CATEGORIES = new Set<SkillCategory>(SKILL_CATEGORIES);

function assertLocalJsonFallbackAllowed(): void {
  if (isProductionEnvironment()) {
    throw new DatabaseError(
      "Database is not configured. Set DATABASE_URL in production.",
      "DB_NOT_CONFIGURED"
    );
  }
}

async function readRaw(): Promise<ManagedSkill[]> {
  assertLocalJsonFallbackAllowed();
  try {
    const raw = await readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ManagedSkill[]) : [];
  } catch {
    return [];
  }
}

async function writeRaw(skills: ManagedSkill[]): Promise<void> {
  assertLocalJsonFallbackAllowed();
  const tmpPath = `${STORE_PATH}.tmp`;
  await writeFile(tmpPath, `${JSON.stringify(skills, null, 2)}\n`, "utf-8");
  await rename(tmpPath, STORE_PATH);
}

export async function getAllAdminSkills(): Promise<ManagedSkill[]> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetAllAdminSkills();
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  const all = await readRaw();
  return all
    .filter((s) => !s.deletedAt)
    .sort((a, b) => a.displayOrder - b.displayOrder || a.createdAt.localeCompare(b.createdAt));
}

export async function getPublishedSkills(): Promise<ManagedSkill[]> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetPublishedSkills();
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  const all = await getAllAdminSkills();
  return all.filter((s) => s.published);
}

export async function getSkillById(id: string): Promise<ManagedSkill | undefined> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetSkillById(id);
    } catch {
      // Fall back to JSON
    }
  }
  const all = await getAllAdminSkills();
  return all.find((s) => s.id === id);
}

export function validateSkillPayload(
  input: unknown,
  existing?: ManagedSkill
): {
  error?: string;
  data?: Omit<ManagedSkill, "id" | "createdAt" | "updatedAt" | "deletedAt">;
} {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Invalid request payload." };
  }
  const obj = input as Record<string, unknown>;

  const name =
    typeof obj.name === "string"
      ? obj.name.trim().slice(0, 100)
      : (existing?.name ?? "");

  if (!name || name.length < 2) {
    return { error: "Skill name is required (at least 2 characters)." };
  }

  const category =
    typeof obj.category === "string"
      ? (obj.category.trim() as SkillCategory)
      : (existing?.category ?? "Web Development");

  if (!VALID_CATEGORIES.has(category)) {
    return { error: "Invalid skill category." };
  }

  const description =
    typeof obj.description === "string"
      ? obj.description.trim().slice(0, 320)
      : (existing?.description ?? "");

  if (!description) {
    return { error: "Short description is required." };
  }

  const rawImage =
    obj.imageUrl !== undefined
      ? sanitizeSafeUrl(obj.imageUrl)
      : existing?.imageUrl;

  const imageUrl = rawImage || DEFAULT_SKILL_IMAGE_BY_CATEGORY[category];

  const displayOrder =
    typeof obj.displayOrder === "number" && Number.isFinite(obj.displayOrder)
      ? Math.max(1, Math.floor(obj.displayOrder))
      : (existing?.displayOrder ?? 1);

  return {
    data: {
      name,
      category,
      description,
      imageUrl,
      displayOrder,
      published:
        obj.published !== undefined ? Boolean(obj.published) : (existing?.published ?? true),
      featured:
        obj.featured !== undefined ? Boolean(obj.featured) : (existing?.featured ?? false),
    },
  };
}

export async function createSkill(
  payload: Omit<ManagedSkill, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<ManagedSkill> {
  if (isDatabaseConfigured()) {
    return dbCreateSkill(payload);
  }
  const all = await readRaw();
  const active = all.filter((s) => !s.deletedAt);
  const maxOrder = active.reduce((max, s) => Math.max(max, s.displayOrder), 0);
  const now = new Date().toISOString();

  const skill: ManagedSkill = {
    ...payload,
    id: crypto.randomUUID(),
    displayOrder: payload.displayOrder > 0 ? payload.displayOrder : maxOrder + 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  all.push(skill);
  await writeRaw(all);
  return skill;
}

export async function updateSkill(
  id: string,
  payload: Omit<ManagedSkill, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<ManagedSkill | null> {
  if (isDatabaseConfigured()) {
    return dbUpdateSkill(id, payload);
  }
  const all = await readRaw();
  const idx = all.findIndex((s) => s.id === id && !s.deletedAt);
  if (idx === -1) return null;

  const updated: ManagedSkill = {
    ...all[idx],
    ...payload,
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  await writeRaw(all);
  return updated;
}

export async function softDeleteSkill(id: string): Promise<boolean> {
  if (isDatabaseConfigured()) {
    return dbSoftDeleteSkill(id);
  }
  const all = await readRaw();
  const idx = all.findIndex((s) => s.id === id && !s.deletedAt);
  if (idx === -1) return false;

  const now = new Date().toISOString();
  all[idx] = { ...all[idx], published: false, deletedAt: now, updatedAt: now };
  await writeRaw(all);
  return true;
}

export async function reorderSkills(orderedIds: string[]): Promise<ManagedSkill[]> {
  if (isDatabaseConfigured()) {
    return dbReorderSkills(orderedIds);
  }
  const all = await readRaw();
  const map = new Map<string, number>();
  orderedIds.forEach((id, i) => map.set(id, i + 1));

  const now = new Date().toISOString();
  const next = all.map((s) => {
    if (s.deletedAt) return s;
    const order = map.get(s.id);
    return order !== undefined && order !== s.displayOrder
      ? { ...s, displayOrder: order, updatedAt: now }
      : s;
  });

  await writeRaw(next);
  return next
    .filter((s) => !s.deletedAt)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

