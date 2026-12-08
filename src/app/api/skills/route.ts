import { NextRequest, NextResponse } from "next/server";
import { enforcePublicRateLimit, toPublicSkillDto } from "../../../lib/api-security";
import { getPublishedSkills } from "../../../lib/skills-store";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const rateLimited = await enforcePublicRateLimit(request, "skills");
  if (rateLimited) return rateLimited;

  try {
    const skills = (await getPublishedSkills()).map(toPublicSkillDto);
    return NextResponse.json({ skills });
  } catch {
    return NextResponse.json({ error: "Failed to load skills." }, { status: 500 });
  }
}

