import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../../lib/api-security";
import { recordSecurityEvent } from "../../../../../lib/security-audit";
import {
  deleteManagedProject,
  getAllAdminProjects,
  updateManagedProject,
  validateProjectPayload,
} from "../../../../../lib/projects-store";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  const { id } = await context.params;
  const all = await getAllAdminProjects();
  const existing = all.find((p) => p.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const parsed = await parseJsonBodySafely(request);
  if (!parsed.ok) return parsed.response;

  const validation = validateProjectPayload(parsed.data, existing);
  if (validation.error || !validation.data) {
    return NextResponse.json(
      { error: validation.error || "Invalid project payload." },
      { status: 400 }
    );
  }

  const result = await updateManagedProject(id, validation.data);
  if (result.error || !result.project) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  revalidatePath("/work");
  revalidatePath(`/work/${result.project.slug}`);
  if (existing.slug !== result.project.slug) {
    revalidatePath(`/work/${existing.slug}`);
  }
  revalidatePath("/sitemap.xml");
  await recordSecurityEvent({
    eventType: "project_updated",
    outcome: "success",
    actor: "admin",
    request,
    targetType: "project",
    targetId: result.project.id,
    metadata: { slug: result.project.slug },
  });
  return NextResponse.json({ project: result.project });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  const { id } = await context.params;
  const result = await deleteManagedProject(id);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  revalidatePath("/work");
  if (result.deletedSlug) {
    revalidatePath(`/work/${result.deletedSlug}`);
  }
  revalidatePath("/sitemap.xml");
  await recordSecurityEvent({
    eventType: "project_deleted",
    outcome: "success",
    actor: "admin",
    request,
    targetType: "project",
    targetId: id,
    metadata: { slug: result.deletedSlug || "" },
  });
  return NextResponse.json({ ok: true });
}

