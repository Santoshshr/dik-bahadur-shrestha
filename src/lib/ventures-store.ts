import crypto from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { WORK_PROJECTS } from "../data/portfolio";
import {
  VENTURE_OPERATIONAL_STATUSES,
  VENTURE_PUBLISH_STATES,
  type ManagedVenture,
  type VentureDashboardStats,
  type VentureOperationalStatus,
  type VenturePublishState,
  type VentureSocialUrls,
} from "../types/venture";
import { DatabaseError, isDatabaseConfigured } from "./db";
import { isProductionEnvironment } from "./server-env";
import {
  dbCreateVenture,
  dbGetAllAdminVentures,
  dbGetPublishedVentures,
  dbGetVentureById,
  dbGetVentureBySlug,
  dbGetVentureDashboardStats,
  dbReorderVentures,
  dbSoftDeleteVenture,
  dbUpdateVenture,
} from "./db/repositories/ventures";

const STORE_PATH = path.join(process.cwd(), "src", "data", "ventures-store.json");

const VALID_STATUSES = new Set<VentureOperationalStatus>(VENTURE_OPERATIONAL_STATUSES);
const VALID_PUBLISH_STATES = new Set<VenturePublishState>(VENTURE_PUBLISH_STATES);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function sanitizeSafeUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  // Allow relative local upload/asset paths
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function asTrimmedString(value: unknown, maxLen = 5000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function asStringArray(value: unknown, maxItems = 30, maxLen = 80): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function asSafeUrlArray(value: unknown, maxItems = 12): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => sanitizeSafeUrl(item))
    .filter((item): item is string => Boolean(item))
    .slice(0, maxItems);
}

function sanitizeSocialUrls(value: unknown): VentureSocialUrls {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const obj = value as Record<string, unknown>;
  const social: VentureSocialUrls = {};
  const linkedin = sanitizeSafeUrl(obj.linkedin);
  const github = sanitizeSafeUrl(obj.github);
  const x = sanitizeSafeUrl(obj.x);
  const instagram = sanitizeSafeUrl(obj.instagram);
  if (linkedin) social.linkedin = linkedin;
  if (github) social.github = github;
  if (x) social.x = x;
  if (instagram) social.instagram = instagram;
  return social;
}

function assertLocalJsonFallbackAllowed(): void {
  if (isProductionEnvironment()) {
    throw new DatabaseError(
      "Database is not configured. Set DATABASE_URL in production.",
      "DB_NOT_CONFIGURED"
    );
  }
}

async function readRawStore(): Promise<ManagedVenture[]> {
  assertLocalJsonFallbackAllowed();
  try {
    const raw = await readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ManagedVenture[]) : [];
  } catch {
    return [];
  }
}

async function writeRawStore(ventures: ManagedVenture[]): Promise<void> {
  assertLocalJsonFallbackAllowed();
  const tmpPath = `${STORE_PATH}.tmp`;
  await writeFile(tmpPath, `${JSON.stringify(ventures, null, 2)}\n`, "utf-8");
  await rename(tmpPath, STORE_PATH);
}

export async function getAllAdminVentures(): Promise<ManagedVenture[]> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetAllAdminVentures();
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  const all = await readRawStore();
  return all
    .filter((v) => !v.deletedAt)
    .sort((a, b) => a.displayOrder - b.displayOrder || a.createdAt.localeCompare(b.createdAt));
}

export async function getPublishedVentures(): Promise<ManagedVenture[]> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetPublishedVentures();
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  const active = await getAllAdminVentures();
  return active.filter((v) => v.publishState === "published");
}

export async function getVentureById(id: string): Promise<ManagedVenture | undefined> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetVentureById(id);
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  const active = await getAllAdminVentures();
  return active.find((v) => v.id === id);
}

export async function getVentureBySlug(
  slug: string,
  options: { includeUnpublished?: boolean } = {}
): Promise<ManagedVenture | undefined> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetVentureBySlug(slug, options);
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  const active = await getAllAdminVentures();
  const found = active.find((v) => v.slug === slug);
  if (!found) return undefined;
  if (!options.includeUnpublished && found.publishState !== "published") {
    return undefined;
  }
  return found;
}

export async function getDashboardStats(): Promise<VentureDashboardStats> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetVentureDashboardStats();
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  const ventures = await getAllAdminVentures();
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
    totalProjects: WORK_PROJECTS.length,
    recentUpdates,
  };
}

export interface VentureInputValidationResult {
  error?: string;
  data?: Omit<ManagedVenture, "id" | "createdAt" | "updatedAt" | "deletedAt">;
}

export function validateVenturePayload(
  input: unknown,
  existing?: ManagedVenture
): VentureInputValidationResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Invalid request payload." };
  }
  const obj = input as Record<string, unknown>;

  const name =
    obj.name !== undefined
      ? asTrimmedString(obj.name, 140)
      : (existing?.name ?? "");

  if (!name || name.length < 2) {
    return { error: "Venture name is required (minimum 2 characters)." };
  }

  const rawSlug =
    obj.slug !== undefined
      ? slugify(asTrimmedString(obj.slug, 140))
      : existing?.slug || slugify(name);

  if (!rawSlug || !SLUG_RE.test(rawSlug)) {
    return { error: "URL slug must contain lowercase letters, numbers, and hyphens only." };
  }

  const industry =
    obj.industry !== undefined
      ? asTrimmedString(obj.industry, 140)
      : (existing?.industry ?? "");

  if (!industry) {
    return { error: "Industry / category is required." };
  }

  const shortDescription =
    obj.shortDescription !== undefined
      ? asTrimmedString(obj.shortDescription, 500)
      : (existing?.shortDescription ?? "");

  if (!shortDescription) {
    return { error: "Short description is required." };
  }

  const fullDescription =
    obj.fullDescription !== undefined
      ? asTrimmedString(obj.fullDescription, 12000)
      : (existing?.fullDescription ?? shortDescription);

  const role =
    obj.role !== undefined
      ? asTrimmedString(obj.role, 140)
      : (existing?.role ?? "");

  if (!role) {
    return { error: "Your role is required." };
  }

  const businessModel =
    obj.businessModel !== undefined
      ? asTrimmedString(obj.businessModel, 300)
      : (existing?.businessModel ?? "");

  const statusCandidate =
    obj.status !== undefined
      ? (asTrimmedString(obj.status, 40) as VentureOperationalStatus)
      : (existing?.status ?? "In Development");

  if (!VALID_STATUSES.has(statusCandidate)) {
    return { error: "Invalid venture status." };
  }

  const publishCandidate =
    obj.publishState !== undefined
      ? (asTrimmedString(obj.publishState, 20) as VenturePublishState)
      : (existing?.publishState ?? "draft");

  if (!VALID_PUBLISH_STATES.has(publishCandidate)) {
    return { error: "Invalid publish state." };
  }

  // Validate explicit websiteUrl if non-empty
  if (
    typeof obj.websiteUrl === "string" &&
    obj.websiteUrl.trim().length > 0 &&
    !sanitizeSafeUrl(obj.websiteUrl)
  ) {
    return { error: "Website URL must start with http:// or https://." };
  }

  const displayOrder =
    typeof obj.displayOrder === "number" && Number.isFinite(obj.displayOrder)
      ? Math.max(0, Math.floor(obj.displayOrder))
      : (existing?.displayOrder ?? 0);

  return {
    data: {
      name,
      slug: rawSlug,
      logoUrl:
        obj.logoUrl !== undefined
          ? (sanitizeSafeUrl(obj.logoUrl) ?? "")
          : (existing?.logoUrl ?? ""),
      coverImageUrl:
        obj.coverImageUrl !== undefined
          ? (sanitizeSafeUrl(obj.coverImageUrl) ?? "")
          : (existing?.coverImageUrl ?? ""),
      galleryImages:
        obj.galleryImages !== undefined
          ? asSafeUrlArray(obj.galleryImages)
          : (existing?.galleryImages ?? []),
      industry,
      shortDescription,
      fullDescription,
      role,
      businessModel,
      websiteUrl:
        obj.websiteUrl !== undefined
          ? (sanitizeSafeUrl(obj.websiteUrl) ?? "")
          : (existing?.websiteUrl ?? ""),
      socialUrls:
        obj.socialUrls !== undefined
          ? sanitizeSocialUrls(obj.socialUrls)
          : (existing?.socialUrls ?? {}),
      technologyStack:
        obj.technologyStack !== undefined
          ? asStringArray(obj.technologyStack)
          : (existing?.technologyStack ?? []),
      startDate:
        obj.startDate !== undefined
          ? asTrimmedString(obj.startDate, 40)
          : (existing?.startDate ?? ""),
      status: statusCandidate,
      publishState: publishCandidate,
      featured:
        obj.featured !== undefined ? Boolean(obj.featured) : (existing?.featured ?? false),
      displayOrder,
      seoTitle:
        obj.seoTitle !== undefined
          ? asTrimmedString(obj.seoTitle, 160)
          : (existing?.seoTitle ?? ""),
      seoDescription:
        obj.seoDescription !== undefined
          ? asTrimmedString(obj.seoDescription, 320)
          : (existing?.seoDescription ?? ""),
      ogImageUrl:
        obj.ogImageUrl !== undefined
          ? (sanitizeSafeUrl(obj.ogImageUrl) ?? "")
          : (existing?.ogImageUrl ?? ""),
    },
  };
}

export async function createVenture(
  payload: Omit<ManagedVenture, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<{ venture?: ManagedVenture; error?: string }> {
  if (isDatabaseConfigured()) {
    try {
      const venture = await dbCreateVenture(payload);
      return { venture };
    } catch (err) {
      if (err instanceof DatabaseError && err.code === "23505") {
        return { error: `A venture with slug "${payload.slug}" already exists.` };
      }
      throw err;
    }
  }

  const all = await readRawStore();
  const active = all.filter((v) => !v.deletedAt);

  if (active.some((v) => v.slug === payload.slug)) {
    return { error: `A venture with slug "${payload.slug}" already exists.` };
  }

  const now = new Date().toISOString();
  const maxOrder = active.reduce((max, v) => Math.max(max, v.displayOrder), 0);

  const venture: ManagedVenture = {
    ...payload,
    id: crypto.randomUUID(),
    displayOrder: payload.displayOrder > 0 ? payload.displayOrder : maxOrder + 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  all.push(venture);
  await writeRawStore(all);
  return { venture };
}

export async function updateVenture(
  id: string,
  payload: Omit<ManagedVenture, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<{ venture?: ManagedVenture; previousSlug?: string; error?: string }> {
  if (isDatabaseConfigured()) {
    const existing = await dbGetVentureById(id);
    if (!existing) return { error: "Venture not found." };
    try {
      const updated = await dbUpdateVenture(id, payload);
      if (!updated) return { error: "Venture not found." };
      return { venture: updated, previousSlug: existing.slug };
    } catch (err) {
      if (err instanceof DatabaseError && err.code === "23505") {
        return { error: `Another venture already uses slug "${payload.slug}".` };
      }
      throw err;
    }
  }

  const all = await readRawStore();
  const idx = all.findIndex((v) => v.id === id && !v.deletedAt);
  if (idx === -1) {
    return { error: "Venture not found." };
  }

  const duplicate = all.some(
    (v) => !v.deletedAt && v.id !== id && v.slug === payload.slug
  );
  if (duplicate) {
    return { error: `Another venture already uses slug "${payload.slug}".` };
  }

  const previousSlug = all[idx].slug;
  const updated: ManagedVenture = {
    ...all[idx],
    ...payload,
    updatedAt: new Date().toISOString(),
  };

  all[idx] = updated;
  await writeRawStore(all);
  return { venture: updated, previousSlug };
}

export async function softDeleteVenture(
  id: string
): Promise<{ deletedSlug?: string; error?: string }> {
  if (isDatabaseConfigured()) {
    const deletedSlug = await dbSoftDeleteVenture(id);
    if (!deletedSlug) return { error: "Venture not found." };
    return { deletedSlug };
  }

  const all = await readRawStore();
  const idx = all.findIndex((v) => v.id === id && !v.deletedAt);
  if (idx === -1) {
    return { error: "Venture not found." };
  }

  const now = new Date().toISOString();
  const deletedSlug = all[idx].slug;
  all[idx] = {
    ...all[idx],
    publishState: "archived",
    deletedAt: now,
    updatedAt: now,
  };

  await writeRawStore(all);
  return { deletedSlug };
}

export async function reorderVentures(orderedIds: string[]): Promise<ManagedVenture[]> {
  if (isDatabaseConfigured()) {
    return dbReorderVentures(orderedIds);
  }

  const all = await readRawStore();
  const orderMap = new Map<string, number>();
  orderedIds.forEach((id, index) => orderMap.set(id, index + 1));

  const now = new Date().toISOString();
  const updated = all.map((v) => {
    if (v.deletedAt) return v;
    const nextOrder = orderMap.get(v.id);
    if (nextOrder !== undefined && nextOrder !== v.displayOrder) {
      return { ...v, displayOrder: nextOrder, updatedAt: now };
    }
    return v;
  });

  await writeRawStore(updated);
  return updated
    .filter((v) => !v.deletedAt)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

