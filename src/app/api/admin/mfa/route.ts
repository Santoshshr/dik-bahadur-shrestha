import { NextRequest, NextResponse } from "next/server";
import {
  getAdminMfaStatus,
  isAdminAuthenticated,
  isSameOriginRequest,
  verifyAdminMfaChallenge,
} from "../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../lib/api-security";
import { isDatabaseConfigured } from "../../../../lib/db";
import {
  dbSaveAdminMfaEnrollment,
  dbUpdateAdminRecoveryCodes,
} from "../../../../lib/db/repositories/mfa";
import { recordSecurityEvent } from "../../../../lib/security-audit";
import {
  buildTotpUri,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from "../../../../lib/totp";

export const runtime = "nodejs";

const MAX_MFA_BODY_BYTES = 4 * 1024;
const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    await recordSecurityEvent({
      eventType: "admin_access_denied",
      outcome: "blocked",
      request,
      targetType: "mfa",
      metadata: { method: "GET" },
    });
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const status = await getAdminMfaStatus();
  return NextResponse.json(status, { headers: NO_STORE_HEADERS });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    await recordSecurityEvent({
      eventType: "admin_access_denied",
      outcome: "blocked",
      request,
      targetType: "mfa",
      metadata: { method: "POST" },
    });
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    await recordSecurityEvent({
      eventType: "admin_csrf_blocked",
      outcome: "blocked",
      request,
      targetType: "mfa",
      metadata: { method: "POST" },
    });
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Connect Neon PostgreSQL (DATABASE_URL) to manage DB-backed MFA." },
      { status: 503 }
    );
  }

  const parsed = await parseJsonBodySafely(request, MAX_MFA_BODY_BYTES);
  if (!parsed.ok) return parsed.response;

  const body =
    parsed.data && typeof parsed.data === "object" && !Array.isArray(parsed.data)
      ? (parsed.data as Record<string, unknown>)
      : {};
  const action = typeof body.action === "string" ? body.action : "";

  if (action === "start_enrollment") {
    const secret = generateTotpSecret();
    const otpauthUri = buildTotpUri({
      secret,
      accountName: "admin",
      issuer: "Santosh Portfolio Admin",
    });
    return NextResponse.json(
      { secret, otpauthUri },
      { headers: NO_STORE_HEADERS }
    );
  }

  if (action === "confirm_enrollment") {
    const secret = typeof body.secret === "string" ? body.secret.trim() : "";
    const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";
    if (secret.length < 16 || !verifyTotpCode(secret, totpCode)) {
      return NextResponse.json(
        { error: "Invalid authenticator code for the setup key." },
        { status: 400 }
      );
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryCodeHashes = recoveryCodes.map(hashRecoveryCode);

    try {
      await dbSaveAdminMfaEnrollment({
        base32Secret: secret,
        recoveryCodeHashes,
      });
      await recordSecurityEvent({
        eventType: "admin_mfa_enrolled",
        outcome: "success",
        actor: "admin",
        request,
        targetType: "mfa",
        metadata: { recoveryCodeCount: recoveryCodes.length },
      });
      return NextResponse.json(
        { ok: true, recoveryCodes },
        { headers: NO_STORE_HEADERS }
      );
    } catch {
      return NextResponse.json(
        { error: "Failed to save MFA enrollment." },
        { status: 500 }
      );
    }
  }

  if (action === "rotate_recovery_codes") {
    const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";
    const verified = await verifyAdminMfaChallenge({ totpCode });
    if (!verified.ok) {
      return NextResponse.json(
        { error: "Valid current authenticator code is required to rotate recovery codes." },
        { status: 401 }
      );
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryCodeHashes = recoveryCodes.map(hashRecoveryCode);

    try {
      await dbUpdateAdminRecoveryCodes(recoveryCodeHashes);
      await recordSecurityEvent({
        eventType: "admin_mfa_recovery_rotated",
        outcome: "success",
        actor: "admin",
        request,
        targetType: "mfa",
        metadata: { recoveryCodeCount: recoveryCodes.length },
      });
      return NextResponse.json(
        { ok: true, recoveryCodes },
        { headers: NO_STORE_HEADERS }
      );
    } catch {
      return NextResponse.json(
        { error: "Failed to rotate recovery codes." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ error: "Unsupported MFA action." }, { status: 400 });
}

