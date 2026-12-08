import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../../lib/admin-auth";
import { isDatabaseConfigured } from "../../../../../lib/db";
import { listOrphanMediaAssets } from "../../../../../lib/db/repositories/media";
import { cleanupOrphanR2Media } from "../../../../../lib/media-service";
import { isR2Configured } from "../../../../../lib/r2";
import { recordSecurityEvent } from "../../../../../lib/security-audit";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!isDatabaseConfigured() || !isR2Configured()) {
    return NextResponse.json({ configured: false, orphans: [] });
  }

  try {
    const orphans = await listOrphanMediaAssets();
    return NextResponse.json({ configured: true, orphans });
  } catch {
    return NextResponse.json(
      { error: "Failed to inspect media assets." },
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

  try {
    const result = await cleanupOrphanR2Media();
    await recordSecurityEvent({
      eventType: "media_orphans_cleaned",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "media",
      metadata: { checked: result.checked, deleted: result.deleted },
    });
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json(
      { error: "Failed to clean up orphan media." },
      { status: 500 }
    );
  }
}

