import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  isSameOriginRequest,
  revokeAdminSession,
  SESSION_COOKIE_OPTIONS,
} from "../../../../lib/admin-auth";
import { recordSecurityEvent } from "../../../../lib/security-audit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    await recordSecurityEvent({
      eventType: "admin_csrf_blocked",
      outcome: "blocked",
      request,
      targetType: "auth",
      metadata: { route: "/api/admin/logout" },
    });
    return NextResponse.json(
      { error: "Forbidden cross-origin request." },
      { status: 403 }
    );
  }

  const existingToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  await revokeAdminSession(existingToken);
  await recordSecurityEvent({
    eventType: "admin_logout",
    outcome: "success",
    actor: "admin",
    request,
    targetType: "auth",
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: 0,
  });
  return response;
}
