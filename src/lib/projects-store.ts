import crypto from "node:crypto";
import { WORK_PROJECTS } from "../data/portfolio";
import type {
  ManagedProject,
  ManagedProjectCaseStudy,
  ManagedProjectPublishState,
} from "../types/project";
import { DatabaseError, isDatabaseConfigured } from "./db";
import { isProductionEnvironment } from "./server-env";
import {
  dbCreateProject,
  dbGetAllAdminProjects,
  dbGetProjectBySlug,
  dbGetPublishedProjects,
  dbReorderProjects,
  dbSoftDeleteProject,
  dbUpdateProject,
} from "./db/repositories/projects";
import { sanitizeSafeUrl, slugify } from "./ventures-store";

const VALID_PUBLISH_STATES = new Set<ManagedProjectPublishState>([
  "draft",
  "published",
  "archived",
]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function fallbackStaticProjects(): ManagedProject[] {
  const now = "2026-01-01T00:00:00.000Z";
  return WORK_PROJECTS.map((p, idx) => ({
    id: `static-project-${idx + 1}`,
    ventureId: null,
    name: p.name,
    slug: p.slug,
    category: p.category,
    classification: p.classification,
    shortDescription: p.shortDescription,
    fullDescription: p.caseStudy.overview,
    role: p.role,
    technologies: p.caseStudy.technologyStack,
    images: p.imageSrc ? [p.imageSrc] : [],
    caseStudy: {
      overview: p.caseStudy.overview,
      objectives: p.caseStudy.objectives,
      problemAndChallenges: p.caseStudy.problemAndChallenges,
      roleSummary: p.caseStudy.roleSummary,
      contributions: p.caseStudy.contributions,
      solutionAndImplementation: p.caseStudy.solutionAndImplementation,
      currentStatus: p.caseStudy.currentStatus,
      lessonsAndFuture: p.caseStudy.lessonsAndFuture,
    },
    projectUrl: p.liveUrl ?? "",
    status: p.status,
    publishState: "published",
    featured: p.featured,
    displayOrder: idx + 1,
    seoTitle: `${p.name} — Case Study`,
    seoDescription: p.shortDescription,
    ogImageUrl: p.imageSrc ?? "",
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }));
}

function assertLocalFallbackAllowed(): void {
  if (isProductionEnvironment()) {
    throw new DatabaseError(
      "Database is not configured. Set DATABASE_URL in production.",
      "DB_NOT_CONFIGURED"
    );
  }
}

export async function getAllAdminProjects(): Promise<ManagedProject[]> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetAllAdminProjects();
    } catch (err) {
      if (isProductionEnvironment()) throw err;
      return fallbackStaticProjects();
    }
  }
  assertLocalFallbackAllowed();
  return fallbackStaticProjects();
}

export async function getPublishedProjects(): Promise<ManagedProject[]> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetPublishedProjects();
    } catch (err) {
      if (isProductionEnvironment()) throw err;
      return fallbackStaticProjects();
    }
  }
  assertLocalFallbackAllowed();
  return fallbackStaticProjects();
}

export async function getManagedProjectBySlug(
  slug: string,
  options: { includeUnpublished?: boolean } = {}
): Promise<ManagedProject | undefined> {
  if (isDatabaseConfigured()) {
    try {
      return await dbGetProjectBySlug(slug, options);
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  assertLocalFallbackAllowed();
  return fallbackStaticProjects().find((p) => p.slug === slug);
}

function asStr(v: unknown, maxLen = 4000): string {
  return typeof v === "string" ? v.trim().slice(0, maxLen) : "";
}

function asStrList(v: unknown, maxItems = 30, maxLen = 120): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((i): i is string => typeof i === "string")
    .map((i) => i.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function validateProjectPayload(
  input: unknown,
  existing?: ManagedProject
): {
  error?: string;
  data?: Omit<ManagedProject, "id" | "createdAt" | "updatedAt" | "deletedAt">;
} {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Invalid request payload." };
  }
  const obj = input as Record<string, unknown>;

  const name = obj.name !== undefined ? asStr(obj.name, 140) : (existing?.name ?? "");
  if (!name || name.length < 2) {
    return { error: "Project name is required (at least 2 characters)." };
  }

  const slug =
    obj.slug !== undefined
      ? slugify(asStr(obj.slug, 140))
      : existing?.slug || slugify(name);
  if (!slug || !SLUG_RE.test(slug)) {
    return { error: "Slug must contain lowercase letters, numbers, and hyphens only." };
  }

  const category =
    obj.category !== undefined ? asStr(obj.category, 140) : (existing?.category ?? "");
  if (!category) {
    return { error: "Project category is required." };
  }

  const shortDescription =
    obj.shortDescription !== undefined
      ? asStr(obj.shortDescription, 500)
      : (existing?.shortDescription ?? "");
  if (!shortDescription) {
    return { error: "Short description is required." };
  }

  const role = obj.role !== undefined ? asStr(obj.role, 140) : (existing?.role ?? "");
  if (!role) {
    return { error: "Your role is required." };
  }

  const classification =
    obj.classification === "Client Project" || obj.classification === "Personal Venture"
      ? obj.classification
      : (existing?.classification ?? "Personal Venture");

  const publishCandidate =
    obj.publishState !== undefined
      ? (asStr(obj.publishState, 20) as ManagedProjectPublishState)
      : (existing?.publishState ?? "draft");
  if (!VALID_PUBLISH_STATES.has(publishCandidate)) {
    return { error: "Invalid publish state." };
  }

  if (
    typeof obj.projectUrl === "string" &&
    obj.projectUrl.trim().length > 0 &&
    !sanitizeSafeUrl(obj.projectUrl)
  ) {
    return { error: "Project URL must start with http:// or https://." };
  }

  const images =
    obj.images !== undefined
      ? Array.isArray(obj.images)
        ? obj.images
            .map((u) => sanitizeSafeUrl(u))
            .filter((u): u is string => Boolean(u))
            .slice(0, 12)
        : []
      : (existing?.images ?? []);

  const caseStudy: ManagedProjectCaseStudy =
    obj.caseStudy && typeof obj.caseStudy === "object" && !Array.isArray(obj.caseStudy)
      ? (obj.caseStudy as ManagedProjectCaseStudy)
      : (existing?.caseStudy ?? {});

  const ventureId =
    obj.ventureId === null || obj.ventureId === ""
      ? null
      : typeof obj.ventureId === "string" &&
          /^[0-9a-f-]{36}$/i.test(obj.ventureId.trim())
        ? obj.ventureId.trim()
        : (existing?.ventureId ?? null);

  return {
    data: {
      ventureId,
      name,
      slug,
      category,
      classification,
      shortDescription,
      fullDescription:
        obj.fullDescription !== undefined
          ? asStr(obj.fullDescription, 12000)
          : (existing?.fullDescription ?? shortDescription),
      role,
      technologies:
        obj.technologies !== undefined
          ? asStrList(obj.technologies)
          : (existing?.technologies ?? []),
      images,
      caseStudy,
      projectUrl:
        obj.projectUrl !== undefined
          ? (sanitizeSafeUrl(obj.projectUrl) ?? "")
          : (existing?.projectUrl ?? ""),
      status:
        obj.status !== undefined
          ? asStr(obj.status, 80) || "In Development"
          : (existing?.status ?? "In Development"),
      publishState: publishCandidate,
      featured:
        obj.featured !== undefined ? Boolean(obj.featured) : (existing?.featured ?? false),
      displayOrder:
        typeof obj.displayOrder === "number" && Number.isFinite(obj.displayOrder)
          ? Math.max(1, Math.floor(obj.displayOrder))
          : (existing?.displayOrder ?? 1),
      seoTitle:
        obj.seoTitle !== undefined ? asStr(obj.seoTitle, 160) : (existing?.seoTitle ?? ""),
      seoDescription:
        obj.seoDescription !== undefined
          ? asStr(obj.seoDescription, 320)
          : (existing?.seoDescription ?? ""),
      ogImageUrl:
        obj.ogImageUrl !== undefined
          ? (sanitizeSafeUrl(obj.ogImageUrl) ?? "")
          : (existing?.ogImageUrl ?? ""),
    },
  };
}

export async function createManagedProject(
  payload: Omit<ManagedProject, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<{ project?: ManagedProject; error?: string }> {
  if (!isDatabaseConfigured()) {
    return {
      error: "Connect Neon PostgreSQL (DATABASE_URL) to create and persist projects.",
    };
  }
  try {
    const project = await dbCreateProject(payload);
    return { project };
  } catch (err) {
    if (err instanceof DatabaseError && err.code === "23505") {
      return { error: `A project with slug "${payload.slug}" already exists.` };
    }
    return { error: "Failed to create project." };
  }
}

export async function updateManagedProject(
  id: string,
  payload: Omit<ManagedProject, "id" | "createdAt" | "updatedAt" | "deletedAt">
): Promise<{ project?: ManagedProject; error?: string }> {
  if (!isDatabaseConfigured()) {
    return {
      error: "Connect Neon PostgreSQL (DATABASE_URL) to update projects.",
    };
  }
  try {
    const project = await dbUpdateProject(id, payload);
    if (!project) return { error: "Project not found." };
    return { project };
  } catch (err) {
    if (err instanceof DatabaseError && err.code === "23505") {
      return { error: `Another project already uses slug "${payload.slug}".` };
    }
    return { error: "Failed to update project." };
  }
}

export async function deleteManagedProject(
  id: string
): Promise<{ deletedSlug?: string; error?: string }> {
  if (!isDatabaseConfigured()) {
    return {
      error: "Connect Neon PostgreSQL (DATABASE_URL) to delete projects.",
    };
  }
  const deletedSlug = await dbSoftDeleteProject(id);
  if (!deletedSlug) return { error: "Project not found." };
  return { deletedSlug };
}

export async function reorderManagedProjects(
  orderedIds: string[]
): Promise<ManagedProject[]> {
  if (!isDatabaseConfigured()) {
    assertLocalFallbackAllowed();
    return fallbackStaticProjects();
  }
  return dbReorderProjects(orderedIds);
}

export function generateProjectId(): string {
  return crypto.randomUUID();
}

