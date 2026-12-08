import { NextRequest, NextResponse } from "next/server";
import type { ManagedSkill } from "../types/skill";
import type { ManagedVenture } from "../types/venture";
import { checkAtomicRateLimit } from "./db/repositories/rate-limit";

export const MAX_JSON_BODY_BYTES = 100 * 1024; // 100 KB
const PUBLIC_API_WINDOW_SECONDS = 60;
const PUBLIC_API_MAX_REQUESTS = 120;

export function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local"
  );
}

export async function parseJsonBodySafely(
  request: NextRequest,
  maxBytes = MAX_JSON_BODY_BYTES
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse }
> {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Content-Type must be application/json." },
        { status: 415 }
      ),
    };
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: `Request body exceeds ${Math.round(maxBytes / 1024)} KB limit.` },
          { status: 413 }
        ),
      };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unable to read request body." },
        { status: 400 }
      ),
    };
  }

  if (Buffer.byteLength(rawText, "utf-8") > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Request body exceeds ${Math.round(maxBytes / 1024)} KB limit.` },
        { status: 413 }
      ),
    };
  }

  try {
    const data = JSON.parse(rawText);
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      ),
    };
  }
}

export async function enforcePublicRateLimit(
  request: NextRequest,
  scope: string
): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const limit = await checkAtomicRateLimit(
    `public_api:${scope}:${ip}`,
    PUBLIC_API_MAX_REQUESTS,
    PUBLIC_API_WINDOW_SECONDS
  );
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds ?? 60),
        },
      }
    );
  }
  return null;
}

export function toPublicVentureDto(v: ManagedVenture) {
  return {
    id: v.id,
    name: v.name,
    slug: v.slug,
    logoUrl: v.logoUrl || "",
    coverImageUrl: v.coverImageUrl || "",
    galleryImages: v.galleryImages,
    industry: v.industry,
    shortDescription: v.shortDescription,
    fullDescription: v.fullDescription,
    role: v.role,
    businessModel: v.businessModel,
    websiteUrl: v.websiteUrl || "",
    socialUrls: v.socialUrls,
    technologyStack: v.technologyStack,
    startDate: v.startDate || "",
    status: v.status,
    featured: v.featured,
    displayOrder: v.displayOrder,
    seoTitle: v.seoTitle || "",
    seoDescription: v.seoDescription || "",
    ogImageUrl: v.ogImageUrl || "",
    updatedAt: v.updatedAt,
  };
}

export function toPublicSkillDto(s: ManagedSkill) {
  return {
    id: s.id,
    name: s.name,
    category: s.category,
    description: s.description,
    imageUrl: s.imageUrl,
    displayOrder: s.displayOrder,
    featured: s.featured,
  };
}

