import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { SITE_URL } from "../../../../../data/portfolio";
import {
  getConfiguredRecoveryEmail,
  isSameOriginRequest,
  verifyRecoveryEmailMatches,
} from "../../../../../lib/admin-auth";
import { getClientIp, parseJsonBodySafely } from "../../../../../lib/api-security";
import { isDatabaseConfigured } from "../../../../../lib/db";
import { dbCreatePasswordResetToken } from "../../../../../lib/db/repositories/password-reset";
import { checkAtomicRateLimit } from "../../../../../lib/db/repositories/rate-limit";
import { recordSecurityEvent } from "../../../../../lib/security-audit";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 4 * 1024;
const TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
const IP_RATE_MAX = 3;
const IP_RATE_WINDOW_SECONDS = 15 * 60;
const ACCOUNT_RATE_MAX = 5;
const ACCOUNT_RATE_WINDOW_SECONDS = 60 * 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const GENERIC_SUCCESS_MESSAGE =
  "If that email is registered for Super Admin access, a password reset link has been sent.";

function hashIpForReset(ip: string): string {
  const salt = process.env.ADMIN_SESSION_SECRET || "local-reset-salt";
  return crypto
    .createHmac("sha256", salt)
    .update(`pwreset-ip:${ip.trim()}`)
    .digest("hex")
    .slice(0, 24);
}

function resolveResetBaseUrl(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (process.env.NODE_ENV !== "production") {
    return request.nextUrl.origin.replace(/\/+$/, "");
  }
  return SITE_URL.replace(/\/+$/, "");
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    await recordSecurityEvent({
      eventType: "admin_csrf_blocked",
      outcome: "blocked",
      request,
      targetType: "password_reset",
      metadata: { route: "/api/admin/password-reset/request" },
    });
    return NextResponse.json(
      { error: "Forbidden cross-origin request." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const clientIp = getClientIp(request);

  const [ipLimit, accountLimit] = await Promise.all([
    checkAtomicRateLimit(
      `pwreset_req:ip:${clientIp}`,
      IP_RATE_MAX,
      IP_RATE_WINDOW_SECONDS
    ),
    checkAtomicRateLimit(
      "pwreset_req:account:superadmin",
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
      metadata: { stage: "request", retryAfterSeconds: retryAfter },
    });
    return NextResponse.json(
      { error: "Too many recovery requests. Please try again later." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(retryAfter),
        },
      }
    );
  }

  const parsed = await parseJsonBodySafely(request, MAX_BODY_BYTES);
  if (!parsed.ok) return parsed.response;

  const email =
    typeof parsed.data === "object" &&
    parsed.data !== null &&
    "email" in parsed.data &&
    typeof parsed.data.email === "string"
      ? parsed.data.email.trim()
      : "";

  if (!email || email.length > 180 || !EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const configuredEmail = getConfiguredRecoveryEmail();
  const resendApiKey = process.env.RESEND_API_KEY?.trim();

  // Fail closed without exposing configuration or account existence
  if (!configuredEmail || !isDatabaseConfigured() || !resendApiKey) {
    await recordSecurityEvent({
      eventType: "admin_password_reset_failed",
      outcome: "failure",
      request,
      clientIp,
      targetType: "password_reset",
      metadata: { reason: "recovery_not_configured" },
    });
    return NextResponse.json(
      { ok: true, message: GENERIC_SUCCESS_MESSAGE },
      { headers: NO_STORE_HEADERS }
    );
  }

  // Constant-time match against explicit ADMIN_RECOVERY_EMAIL only
  if (!verifyRecoveryEmailMatches(email)) {
    await recordSecurityEvent({
      eventType: "admin_password_reset_failed",
      outcome: "failure",
      request,
      clientIp,
      targetType: "password_reset",
      metadata: { reason: "unrecognized_recipient" },
    });
    return NextResponse.json(
      { ok: true, message: GENERIC_SUCCESS_MESSAGE },
      { headers: NO_STORE_HEADERS }
    );
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  try {
    await dbCreatePasswordResetToken({
      tokenHash,
      requestedIpHash: hashIpForReset(clientIp),
      ttlSeconds: TOKEN_TTL_SECONDS,
    });
  } catch {
    await recordSecurityEvent({
      eventType: "admin_password_reset_failed",
      outcome: "failure",
      request,
      clientIp,
      targetType: "password_reset",
      metadata: { reason: "db_write_failed" },
    });
    return NextResponse.json(
      { ok: true, message: GENERIC_SUCCESS_MESSAGE },
      { headers: NO_STORE_HEADERS }
    );
  }

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const resetUrl = `${resolveResetBaseUrl(request)}${basePath}/admin/reset-password?token=${rawToken}`;
  const fromEmail =
    process.env.CONTACT_FROM_EMAIL?.trim() ||
    "Portfolio Security <onboarding@resend.dev>";

  try {
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [configuredEmail],
        subject: "Super Admin Password Reset Request",
        text: [
          "A password reset was requested for your Super Admin account.",
          "",
          "Use the single-use link below within 15 minutes to set a new password:",
          resetUrl,
          "",
          "If you did not request this reset, you can safely ignore this email. Your password will remain unchanged and existing MFA protections remain active.",
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!resendRes.ok) {
      await recordSecurityEvent({
        eventType: "admin_password_reset_failed",
        outcome: "failure",
        request,
        clientIp,
        targetType: "password_reset",
        metadata: { reason: "email_delivery_failed" },
      });
    } else {
      await recordSecurityEvent({
        eventType: "admin_password_reset_requested",
        outcome: "success",
        request,
        clientIp,
        targetType: "password_reset",
        metadata: { ttlMinutes: 15 },
      });
    }
  } catch {
    await recordSecurityEvent({
      eventType: "admin_password_reset_failed",
      outcome: "failure",
      request,
      clientIp,
      targetType: "password_reset",
      metadata: { reason: "email_network_error" },
    });
  }

  return NextResponse.json(
    { ok: true, message: GENERIC_SUCCESS_MESSAGE },
    { headers: NO_STORE_HEADERS }
  );
}

