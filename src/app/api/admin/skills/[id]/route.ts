import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../../lib/api-security";
import { recordSecurityEvent } from "../../../../../lib/security-audit";
import {
  getSkillById,
  softDeleteSkill,
  updateSkill,
  validateSkillPayload,
} from "../../../../../lib/skills-store";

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
  const existing = await getSkillById(id);
  if (!existing) {
    return NextResponse.json({ error: "Skill not found." }, { status: 404 });
  }

  const parsed = await parseJsonBodySafely(request);
  if (!parsed.ok) return parsed.response;

  const validation = validateSkillPayload(parsed.data, existing);
  if (validation.error || !validation.data) {
    return NextResponse.json(
      { error: validation.error || "Invalid skill payload." },
      { status: 400 }
    );
  }

  try {
    const skill = await updateSkill(id, validation.data);
    if (!skill) {
      return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    }
    revalidatePath("/");
    revalidatePath("/expertise");
    await recordSecurityEvent({
      eventType: "skill_updated",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "skill",
      targetId: skill.id,
      metadata: { name: skill.name, category: skill.category },
    });
    return NextResponse.json({ skill });
  } catch {
    return NextResponse.json({ error: "Failed to update skill." }, { status: 500 });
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
    const ok = await softDeleteSkill(id);
    if (!ok) {
      return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    }
    revalidatePath("/");
    revalidatePath("/expertise");
    await recordSecurityEvent({
      eventType: "skill_deleted",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "skill",
      targetId: id,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete skill." }, { status: 500 });
  }
}

