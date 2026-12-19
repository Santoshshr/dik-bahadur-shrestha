import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkLoginRateLimit,
  createAdminSession,
  isAdminConfigured,
  isSameOriginRequest,
  isTotpEnabled,
  resetLoginRateLimit,
  SESSION_COOKIE_OPTIONS,
  verifyAdminMfaChallenge,
  verifyAdminPassword,
} from "../../../../lib/admin-auth";
import { getClientIp, parseJsonBodySafely } from "../../../../lib/api-security";
import { recordSecurityEvent } from "../../../../lib/security-audit";

export const runtime = "nodejs";

const MAX_LOGIN_BODY_BYTES = 4 * 1024;

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    await recordSecurityEvent({
      eventType: "admin_csrf_blocked",
      outcome: "blocked",
      request,
      targetType: "auth",
      metadata: { route: "/api/admin/login" },
    });
    return NextResponse.json(
      { error: "Forbidden cross-origin request." },
      { status: 403 }
    );
  }
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin authentication is not properly configured on the server." },
      { status: 503 }
    );
  }

  const clientIp = getClientIp(request);
  const limit = await checkLoginRateLimit(clientIp);
  if (!limit.allowed) {
    await recordSecurityEvent({
      eventType: "admin_login_rate_limited",
      outcome: "blocked",
      request,
      clientIp,
      targetType: "auth",
      metadata: { retryAfterSeconds: limit.retryAfterSeconds ?? 60 },
    });
    return NextResponse.json(
      {
        error: `Too many login attempts. Try again in ${limit.retryAfterSeconds ?? 60}s.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds ?? 60),
        },
      }
    );
  }

  const parsed = await parseJsonBodySafely(request, MAX_LOGIN_BODY_BYTES);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  const password =
    typeof body === "object" &&
    body !== null &&
    "password" in body &&
    typeof body.password === "string"
      ? body.password
      : "";

  const totpCode =
    typeof body === "object" &&
    body !== null &&
    "totpCode" in body &&
    typeof body.totpCode === "string"
      ? body.totpCode
      : "";

  const recoveryCode =
    typeof body === "object" &&
    body !== null &&
    "recoveryCode" in body &&
    typeof body.recoveryCode === "string"
      ? body.recoveryCode
      : "";

  const passwordValid = await verifyAdminPassword(password);
  const mfaResult = passwordValid
    ? await verifyAdminMfaChallenge({ totpCode, recoveryCode })
    : { ok: false };

  if (!passwordValid || !mfaResult.ok) {
    await recordSecurityEvent({
      eventType: mfaResult.replayBlocked
        ? "admin_mfa_replay_blocked"
        : "admin_login_failed",
      outcome: mfaResult.replayBlocked ? "blocked" : "failure",
      request,
      clientIp,
      targetType: "auth",
      metadata: {
        mfaRequired: process.env.NODE_ENV === "production" || isTotpEnabled(),
      },
    });
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401 }
    );
  }

  const existingToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  let token: string | null = null;
  try {
    token = await createAdminSession({
      existingToken,
      clientIp,
      userAgent: request.headers.get("user-agent") || "",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to initialize admin session." },
      { status: 500 }
    );
  }

  if (!token) {
    return NextResponse.json(
      { error: "Failed to initialize admin session." },
      { status: 500 }
    );
  }

  await resetLoginRateLimit(clientIp);
  if (mfaResult.method === "recovery") {
    await recordSecurityEvent({
      eventType: "admin_mfa_recovery_used",
      outcome: "success",
      actor: "admin",
      request,
      clientIp,
      targetType: "mfa",
    });
  }
  await recordSecurityEvent({
    eventType: "admin_login_success",
    outcome: "success",
    actor: "admin",
    request,
    clientIp,
    targetType: "auth",
    metadata: {
      mfaMethod: mfaResult.method || "none",
      rotated: Boolean(existingToken),
    },
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
  return response;
}
