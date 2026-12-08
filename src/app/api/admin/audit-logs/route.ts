import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "../../../../lib/admin-auth";
import {
  listSecurityAuditLogs,
  recordSecurityEvent,
} from "../../../../lib/security-audit";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    await recordSecurityEvent({
      eventType: "admin_access_denied",
      outcome: "blocked",
      request,
      targetType: "audit_logs",
      metadata: { method: "GET" },
    });
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const rawLimit = Number(request.nextUrl.searchParams.get("limit") || "50");
  const limit = Number.isFinite(rawLimit) ? rawLimit : 50;

  try {
    const result = await listSecurityAuditLogs(limit);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load security audit logs." },
      { status: 500 }
    );
  }
}

