import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  hashAdminPassword,
  isSameOriginRequest,
  SESSION_COOKIE_OPTIONS,
  validateNewAdminPassword,
} from "../../../../../lib/admin-auth";
import { getClientIp, parseJsonBodySafely } from "../../../../../lib/api-security";
import { isDatabaseConfigured } from "../../../../../lib/db";
import { dbConsumePasswordResetAndUpdatePassword } from "../../../../../lib/db/repositories/password-reset";
import { checkAtomicRateLimit } from "../../../../../lib/db/repositories/rate-limit";
import { recordSecurityEvent } from "../../../../../lib/security-audit";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 4 * 1024;
const IP_RATE_MAX = 5;
const IP_RATE_WINDOW_SECONDS = 15 * 60;
const ACCOUNT_RATE_MAX = 10;
const ACCOUNT_RATE_WINDOW_SECONDS = 60 * 60;
const HEX_TOKEN_RE = /^[0-9a-f]{64}$/;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    await recordSecurityEvent({
      eventType: "admin_csrf_blocked",
      outcome: "blocked",
      request,
      targetType: "password_reset",
      metadata: { route: "/api/admin/password-reset/confirm" },
    });
    return NextResponse.json(
      { error: "Forbidden cross-origin request." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const clientIp = getClientIp(request);

  const [ipLimit, accountLimit] = await Promise.all([
    checkAtomicRateLimit(
      `pwreset_confirm:ip:${clientIp}`,
      IP_RATE_MAX,
      IP_RATE_WINDOW_SECONDS
    ),
    checkAtomicRateLimit(
      "pwreset_confirm:account:superadmin",
      ACCOUNT_RATE_MAX,
      ACCOUNT_RATE_WINDOW_SECONDS
    ),
  ]);

  if (!ipLimit.allowed || !accountLimit.allowed) {
    const retryAfter = Math.max(
      ipLimit.retryAfterSeconds ?? 0,
      accountLimit.retryAfterSeconds ?? 0,
      60
    );
    await recordSecurityEvent({
      eventType: "admin_password_reset_rate_limited",
      outcome: "blocked",
      request,
      clientIp,
      targetType: "password_reset",
      metadata: { stage: "confirm", retryAfterSeconds: retryAfter },
    });
    return NextResponse.json(
      { error: "Too many reset attempts. Please try again later." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(retryAfter),
        },
      }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Password recovery is not configured on this server." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = await parseJsonBodySafely(request, MAX_BODY_BYTES);
  if (!parsed.ok) return parsed.response;

  const body =
    parsed.data && typeof parsed.data === "object" && !Array.isArray(parsed.data)
      ? (parsed.data as Record<string, unknown>)
      : {};

  const rawToken = typeof body.token === "string" ? body.token.trim().toLowerCase() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!HEX_TOKEN_RE.test(rawToken)) {
    await recordSecurityEvent({
      eventType: "admin_password_reset_failed",
      outcome: "failure",
      request,
      clientIp,
      targetType: "password_reset",
      metadata: { reason: "malformed_token" },
    });
    return NextResponse.json(
      { error: "Reset link is invalid, expired, or has already been used." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { error: "Passwords do not match." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const policyError = validateNewAdminPassword(newPassword);
  if (policyError) {
    return NextResponse.json(
      { error: policyError },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const newPasswordHash = hashAdminPassword(newPassword);

  try {
    const result = await dbConsumePasswordResetAndUpdatePassword({
      tokenHash,
      newPasswordHash,
    });

    if (!result.consumed) {
      await recordSecurityEvent({
        eventType: "admin_password_reset_failed",
        outcome: "failure",
        request,
        clientIp,
        targetType: "password_reset",
        metadata: { reason: "invalid_or_expired_token" },
      });
      return NextResponse.json(
        { error: "Reset link is invalid, expired, or has already been used." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    await recordSecurityEvent({
      eventType: "admin_password_reset_completed",
      outcome: "success",
      actor: "admin",
      request,
      clientIp,
      targetType: "password_reset",
      metadata: { sessionsRevoked: true },
    });

    const response = NextResponse.json(
      {
        ok: true,
        message:
          "Password updated successfully. All existing sessions have been signed out.",
      },
      { headers: NO_STORE_HEADERS }
    );
    response.cookies.set(ADMIN_COOKIE_NAME, "", {
      ...SESSION_COOKIE_OPTIONS,
      maxAge: 0,
    });
    return response;
  } catch {
    await recordSecurityEvent({
      eventType: "admin_password_reset_failed",
      outcome: "failure",
      request,
      clientIp,
      targetType: "password_reset",
      metadata: { reason: "internal_error" },
    });
    return NextResponse.json(
      { error: "Unable to complete password reset. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

