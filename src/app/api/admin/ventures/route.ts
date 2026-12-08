import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../lib/api-security";
import { recordSecurityEvent } from "../../../../lib/security-audit";
import {
  createVenture,
  getAllAdminVentures,
  getDashboardStats,
  validateVenturePayload,
} from "../../../../lib/ventures-store";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const [ventures, stats] = await Promise.all([
      getAllAdminVentures(),
      getDashboardStats(),
    ]);
    return NextResponse.json({ ventures, stats });
  } catch {
    return NextResponse.json(
      { error: "Failed to load admin ventures." },
      { status: 500 }
    );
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

  const validation = validateVenturePayload(parsed.data);
  if (validation.error || !validation.data) {
    return NextResponse.json(
      { error: validation.error || "Invalid venture payload." },
      { status: 400 }
    );
  }

  try {
    const result = await createVenture(validation.data);
    if (result.error || !result.venture) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    revalidatePath("/");
    revalidatePath("/work");
    revalidatePath("/ventures");
    revalidatePath(`/ventures/${result.venture.slug}`);
    revalidatePath("/sitemap.xml");
    await recordSecurityEvent({
      eventType: "venture_created",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "venture",
      targetId: result.venture.id,
      metadata: { slug: result.venture.slug, publishState: result.venture.publishState },
    });

    return NextResponse.json({ venture: result.venture }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save venture. Check server write permissions." },
      { status: 500 }
    );
  }
}

