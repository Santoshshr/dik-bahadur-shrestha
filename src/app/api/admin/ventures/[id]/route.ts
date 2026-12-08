import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../../lib/api-security";
import { recordSecurityEvent } from "../../../../../lib/security-audit";
import {
  getVentureById,
  softDeleteVenture,
  updateVenture,
  validateVenturePayload,
} from "../../../../../lib/ventures-store";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  const venture = await getVentureById(id);
  if (!venture) {
    return NextResponse.json({ error: "Venture not found." }, { status: 404 });
  }
  return NextResponse.json({ venture });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await getVentureById(id);
  if (!existing) {
    return NextResponse.json({ error: "Venture not found." }, { status: 404 });
  }

  const parsed = await parseJsonBodySafely(request);
  if (!parsed.ok) return parsed.response;

  const validation = validateVenturePayload(parsed.data, existing);
  if (validation.error || !validation.data) {
    return NextResponse.json(
      { error: validation.error || "Invalid venture payload." },
      { status: 400 }
    );
  }

  try {
    const result = await updateVenture(id, validation.data);
    if (result.error || !result.venture) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    revalidatePath("/");
    revalidatePath("/work");
    revalidatePath("/ventures");
    revalidatePath(`/ventures/${result.venture.slug}`);
    if (result.previousSlug && result.previousSlug !== result.venture.slug) {
      revalidatePath(`/ventures/${result.previousSlug}`);
    }
    revalidatePath("/sitemap.xml");
    await recordSecurityEvent({
      eventType: "venture_updated",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "venture",
      targetId: result.venture.id,
      metadata: { slug: result.venture.slug, publishState: result.venture.publishState },
    });

    return NextResponse.json({ venture: result.venture });
  } catch {
    return NextResponse.json(
      { error: "Failed to update venture. Check server write permissions." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const result = await softDeleteVenture(id);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }

    revalidatePath("/");
    revalidatePath("/work");
    revalidatePath("/ventures");
    if (result.deletedSlug) {
      revalidatePath(`/ventures/${result.deletedSlug}`);
    }
    revalidatePath("/sitemap.xml");
    await recordSecurityEvent({
      eventType: "venture_deleted",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "venture",
      targetId: id,
      metadata: { slug: result.deletedSlug || "" },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete venture." },
      { status: 500 }
    );
  }
}

