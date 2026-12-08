import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../../lib/api-security";
import { recordSecurityEvent } from "../../../../../lib/security-audit";
import { reorderManagedProjects } from "../../../../../lib/projects-store";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  const parsed = await parseJsonBodySafely(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  const orderedIds =
    typeof body === "object" &&
    body !== null &&
    "orderedIds" in body &&
    Array.isArray(body.orderedIds)
      ? body.orderedIds.filter((id): id is string => typeof id === "string")
      : [];

  if (orderedIds.length === 0) {
    return NextResponse.json({ error: "orderedIds array is required." }, { status: 400 });
  }

  try {
    const projects = await reorderManagedProjects(orderedIds);
    revalidatePath("/work");
    await recordSecurityEvent({
      eventType: "projects_reordered",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "project",
      metadata: { count: orderedIds.length },
    });
    return NextResponse.json({ projects });
  } catch {
    return NextResponse.json({ error: "Failed to reorder projects." }, { status: 500 });
  }
}

