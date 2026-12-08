import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../lib/api-security";
import { recordSecurityEvent } from "../../../../lib/security-audit";
import {
  createManagedProject,
  getAllAdminProjects,
  validateProjectPayload,
} from "../../../../lib/projects-store";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const projects = await getAllAdminProjects();
    return NextResponse.json({ projects });
  } catch {
    return NextResponse.json({ error: "Failed to load projects." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  const parsed = await parseJsonBodySafely(request);
  if (!parsed.ok) return parsed.response;

  const validation = validateProjectPayload(parsed.data);
  if (validation.error || !validation.data) {
    return NextResponse.json(
      { error: validation.error || "Invalid project payload." },
      { status: 400 }
    );
  }

  const result = await createManagedProject(validation.data);
  if (result.error || !result.project) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  revalidatePath("/work");
  revalidatePath(`/work/${result.project.slug}`);
  revalidatePath("/sitemap.xml");
  await recordSecurityEvent({
    eventType: "project_created",
    outcome: "success",
    actor: "admin",
    request,
    targetType: "project",
    targetId: result.project.id,
    metadata: { slug: result.project.slug },
  });
  return NextResponse.json({ project: result.project }, { status: 201 });
}

