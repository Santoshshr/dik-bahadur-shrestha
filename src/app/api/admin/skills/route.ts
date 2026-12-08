import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../lib/api-security";
import { recordSecurityEvent } from "../../../../lib/security-audit";
import {
  createSkill,
  getAllAdminSkills,
  validateSkillPayload,
} from "../../../../lib/skills-store";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const skills = await getAllAdminSkills();
    return NextResponse.json({ skills });
  } catch {
    return NextResponse.json({ error: "Failed to load skills." }, { status: 500 });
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

  const validation = validateSkillPayload(parsed.data);
  if (validation.error || !validation.data) {
    return NextResponse.json(
      { error: validation.error || "Invalid skill payload." },
      { status: 400 }
    );
  }

  try {
    const skill = await createSkill(validation.data);
    revalidatePath("/");
    revalidatePath("/expertise");
    await recordSecurityEvent({
      eventType: "skill_created",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "skill",
      targetId: skill.id,
      metadata: { name: skill.name, category: skill.category },
    });
    return NextResponse.json({ skill }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save skill." }, { status: 500 });
  }
}

