import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { isDatabaseConfigured } from "./db";
import {
  checkAtomicRateLimit,
  resetAtomicRateLimit,
  type RateLimitResult,
} from "./db/repositories/rate-limit";
import {
  dbConsumeRecoveryCodeAtomically,
  dbConsumeTotpStepAtomically,
  dbGetAdminMfaSettings,
  decryptMfaSecret,
} from "./db/repositories/mfa";
import { dbGetActiveAdminPasswordHash } from "./db/repositories/password-reset";
import {
  dbCreateAdminSession,
  dbPruneExpiredAdminSessions,
  dbRevokeAdminSessionByHash,
  dbRevokeAllAdminSessions,
  dbValidateAndTouchAdminSession,
} from "./db/repositories/sessions";
import { assertServerRuntime } from "./server-env";
import { verifyTotpCode, verifyTotpCodeWithStep } from "./totp";

assertServerRuntime("admin-auth");

export const ADMIN_COOKIE_NAME = "admin_session";
export const SESSION_IDLE_TIMEOUT_SECONDS = 60 * 60; // 60 minutes
export const SESSION_ABSOLUTE_TTL_SECONDS = 60 * 60 * 24; // 24 hours

const LOGIN_RATE_WINDOW_SECONDS = 15 * 60;
const LOGIN_RATE_MAX_ATTEMPTS = 10;
const MIN_SESSION_SECRET_LENGTH = 32;

// Strictly isolated local-development fallback (used ONLY when NODE_ENV !== "production" and DATABASE_URL is unset)
interface DevSessionEntry {
  createdAt: number;
  lastSeenAt: number;
  expiresAt: number;
  credentialFingerprint: string;
}
const devFallbackSessions = new Map<string, DevSessionEntry>();

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function hashTextBuffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

function isValidScryptHash(value: string | undefined): value is string {
  if (!value || !value.startsWith("scrypt:")) return false;
  const parts = value.split(":");
  if (parts.length !== 3) return false;
  const [, saltHex, keyHex] = parts;
  return (
    /^[0-9a-f]+$/i.test(saltHex) &&
    /^[0-9a-f]+$/i.test(keyHex) &&
    saltHex.length >= 32 &&
    keyHex.length >= 64
  );
}

/**
 * Returns the dedicated session signing secret.
 * In production, requires ADMIN_SESSION_SECRET >= 32 chars and strictly separate
 * from password credentials.
 */
function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() || "";
  if (isProduction()) {
    if (secret.length < MIN_SESSION_SECRET_LENGTH) return null;
    if (
      secret === process.env.ADMIN_PASSWORD_HASH?.trim() ||
      (process.env.ADMIN_PASSWORD && secret === process.env.ADMIN_PASSWORD.trim())
    ) {
      return null;
    }
    return secret;
  }

  // Local development only
  if (secret.length > 0) return secret;
  return null;
}

/**
 * Fingerprint tied to current active admin credentials (DB override or env bootstrap)
 * so rotating ADMIN_SESSION_SECRET or resetting the password immediately invalidates
 * all existing sessions.
 */
async function getCredentialFingerprint(): Promise<string | null> {
  const secret = getSessionSecret();
  if (!secret) return null;
  const dbHash = await dbGetActiveAdminPasswordHash();
  const passwordMaterial =
    (isValidScryptHash(dbHash ?? undefined) ? dbHash : null) ||
    (isProduction()
      ? process.env.ADMIN_PASSWORD_HASH?.trim()
      : process.env.ADMIN_PASSWORD_HASH?.trim() || process.env.ADMIN_PASSWORD?.trim());
  if (!passwordMaterial) return null;
  return sha256Hex(`${secret}:${passwordMaterial}`);
}

export function getConfiguredRecoveryEmail(): string | null {
  const raw = process.env.ADMIN_RECOVERY_EMAIL?.trim().toLowerCase();
  if (!raw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return null;
  return raw;
}

export function verifyRecoveryEmailMatches(candidateEmail: string): boolean {
  const expected = getConfiguredRecoveryEmail();
  const normalized = candidateEmail.trim().toLowerCase();
  if (!expected || !normalized) return false;
  return crypto.timingSafeEqual(
    hashTextBuffer(normalized),
    hashTextBuffer(expected)
  );
}

export function validateNewAdminPassword(password: string): string | null {
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    return "Password must be between 12 and 128 characters.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include at least one symbol.";
  }
  return null;
}

export function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt.toString("hex")}:${derivedKey.toString("hex")}`;
}

export function isTotpEnabled(): boolean {
  return Boolean(
    process.env.ADMIN_TOTP_SECRET &&
      process.env.ADMIN_TOTP_SECRET.trim().length >= 16
  );
}

// Local-development-only TOTP replay guard when DATABASE_URL is not configured
let lastLocalDevTotpStep: number | null = null;

async function resolveActiveTotpSecret(): Promise<{
  secret: string | null;
  source: "database" | "env" | "none";
  recoveryCodesRemaining: number;
}> {
  let recoveryCodesRemaining = 0;
  if (isDatabaseConfigured()) {
    try {
      const record = await dbGetAdminMfaSettings();
      if (record) {
        recoveryCodesRemaining = record.recoveryCodeHashes.length;
        if (record.enabled && record.encryptedSecret) {
          const decrypted = decryptMfaSecret(record.encryptedSecret);
          if (decrypted && decrypted.length >= 16) {
            return {
              secret: decrypted,
              source: "database",
              recoveryCodesRemaining,
            };
          }
        }
      }
    } catch {
      // Fall through to env secret if migration 0003 hasn't been applied yet
    }
  }

  const envSecret = process.env.ADMIN_TOTP_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return {
      secret: envSecret,
      source: "env",
      recoveryCodesRemaining,
    };
  }

  return {
    secret: null,
    source: "none",
    recoveryCodesRemaining,
  };
}

export async function getAdminMfaStatus(): Promise<{
  enabled: boolean;
  source: "database" | "env" | "none";
  recoveryCodesRemaining: number;
  dbConfigured: boolean;
}> {
  const active = await resolveActiveTotpSecret();
  return {
    enabled: active.secret !== null,
    source: active.source,
    recoveryCodesRemaining: active.recoveryCodesRemaining,
    dbConfigured: isDatabaseConfigured(),
  };
}

export async function verifyAdminMfaChallenge(input: {
  totpCode?: string;
  recoveryCode?: string;
}): Promise<{
  ok: boolean;
  method?: "totp" | "recovery" | "not_required";
  replayBlocked?: boolean;
}> {
  const recoveryCode = input.recoveryCode?.trim() || "";
  if (recoveryCode) {
    if (!isDatabaseConfigured()) {
      return { ok: false };
    }
    const consumed = await dbConsumeRecoveryCodeAtomically(recoveryCode);
    return consumed ? { ok: true, method: "recovery" } : { ok: false };
  }

  const active = await resolveActiveTotpSecret();
  if (!active.secret) {
    // Production fail-closed: MFA is mandatory in production
    return isProduction() ? { ok: false } : { ok: true, method: "not_required" };
  }

  const matchedStep = verifyTotpCodeWithStep(active.secret, input.totpCode || "");
  if (matchedStep === null) {
    return { ok: false };
  }

  // Enforce single-use replay protection per 30-second TOTP time-step
  if (isDatabaseConfigured()) {
    try {
      const fresh = await dbConsumeTotpStepAtomically(matchedStep);
      if (!fresh) {
        return { ok: false, replayBlocked: true };
      }
      return { ok: true, method: "totp" };
    } catch {
      // Production fail-closed if replay-protection column/table is unavailable
      if (isProduction()) {
        return { ok: false };
      }
    }
  }

  if (lastLocalDevTotpStep !== null && matchedStep <= lastLocalDevTotpStep) {
    return { ok: false, replayBlocked: true };
  }
  lastLocalDevTotpStep = matchedStep;
  return { ok: true, method: "totp" };
}

export function verifyAdminTotp(code: string): boolean {
  const secret = process.env.ADMIN_TOTP_SECRET?.trim();
  if (!secret) {
    // Production fail-closed: MFA is mandatory in production
    return !isProduction();
  }
  return verifyTotpCode(secret, code);
}

/**
 * In production: requires valid scrypt ADMIN_PASSWORD_HASH, separate 32+ char
 * ADMIN_SESSION_SECRET, configured DATABASE_URL, and ADMIN_TOTP_SECRET (MFA).
 * Plaintext ADMIN_PASSWORD is strictly disabled in production.
 */
export function isAdminConfigured(): boolean {
  const secret = getSessionSecret();
  if (!secret) return false;

  if (isProduction()) {
    return (
      isValidScryptHash(process.env.ADMIN_PASSWORD_HASH) &&
      isDatabaseConfigured() &&
      isTotpEnabled()
    );
  }

  return Boolean(
    isValidScryptHash(process.env.ADMIN_PASSWORD_HASH) ||
      (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0)
  );
}

function verifyScryptHash(candidate: string, scryptHash: string): boolean {
  const [, saltHex, expectedKeyHex] = scryptHash.split(":");
  try {
    const salt = Buffer.from(saltHex, "hex");
    const expectedKey = Buffer.from(expectedKeyHex, "hex");
    const derivedKey = crypto.scryptSync(candidate, salt, expectedKey.length);
    if (derivedKey.length !== expectedKey.length) return false;
    return crypto.timingSafeEqual(derivedKey, expectedKey);
  } catch {
    return false;
  }
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  if (!candidate) return false;

  // Priority 1: DB-persisted password hash (set via verified Super Admin password reset)
  const dbHash = await dbGetActiveAdminPasswordHash();
  if (isValidScryptHash(dbHash ?? undefined)) {
    return verifyScryptHash(candidate, dbHash!);
  }

  // Priority 2: Environment bootstrap scrypt hash
  const scryptHash = process.env.ADMIN_PASSWORD_HASH;
  if (isValidScryptHash(scryptHash)) {
    return verifyScryptHash(candidate, scryptHash);
  }

  // Plaintext fallback strictly forbidden in production
  if (isProduction()) {
    return false;
  }

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return crypto.timingSafeEqual(hashTextBuffer(candidate), hashTextBuffer(expected));
}

function hashSessionToken(rawToken: string): string {
  return sha256Hex(rawToken);
}

/**
 * Creates a cryptographically random 256-bit session token, rotates away any
 * previous session token to prevent session fixation, and stores only its
 * SHA-256 hash in PostgreSQL (or isolated local-dev fallback when DATABASE_URL is unset).
 */
export async function createAdminSession(input: {
  existingToken?: string;
  clientIp: string;
  userAgent: string;
}): Promise<string | null> {
  const fingerprint = await getCredentialFingerprint();
  if (!fingerprint) return null;

  // Rotate: revoke any prior session cookie carried on login
  if (input.existingToken) {
    await revokeAdminSession(input.existingToken);
  }

  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);

  if (isDatabaseConfigured()) {
    const ipHash = sha256Hex(`${getSessionSecret()}:${input.clientIp}`);
    await dbCreateAdminSession({
      tokenHash,
      credentialFingerprint: fingerprint,
      absoluteTtlSeconds: SESSION_ABSOLUTE_TTL_SECONDS,
      ipHash,
      userAgent: input.userAgent,
    });
    // Opportunistic non-blocking prune of old expired rows
    void dbPruneExpiredAdminSessions().catch(() => {});
    return rawToken;
  }

  // Never allow in-memory fallback in production
  if (isProduction()) {
    return null;
  }

  const now = Date.now();
  devFallbackSessions.set(tokenHash, {
    createdAt: now,
    lastSeenAt: now,
    expiresAt: now + SESSION_ABSOLUTE_TTL_SECONDS * 1000,
    credentialFingerprint: fingerprint,
  });
  return rawToken;
}

export async function verifyAdminSession(
  rawToken: string | undefined
): Promise<boolean> {
  if (!rawToken || rawToken.length < 32 || rawToken.length > 128) {
    return false;
  }

  const fingerprint = await getCredentialFingerprint();
  if (!fingerprint) return false;

  const tokenHash = hashSessionToken(rawToken);

  if (isDatabaseConfigured()) {
    try {
      return await dbValidateAndTouchAdminSession({
        tokenHash,
        credentialFingerprint: fingerprint,
        idleTimeoutSeconds: SESSION_IDLE_TIMEOUT_SECONDS,
      });
    } catch {
      return false;
    }
  }

  // Never allow in-memory fallback in production
  if (isProduction()) {
    return false;
  }

  const entry = devFallbackSessions.get(tokenHash);
  if (!entry) return false;

  const now = Date.now();
  const idleExpired = now - entry.lastSeenAt > SESSION_IDLE_TIMEOUT_SECONDS * 1000;
  const absoluteExpired = now > entry.expiresAt;
  const fingerprintChanged = entry.credentialFingerprint !== fingerprint;

  if (idleExpired || absoluteExpired || fingerprintChanged) {
    devFallbackSessions.delete(tokenHash);
    return false;
  }

  entry.lastSeenAt = now;
  return true;
}

export async function revokeAdminSession(
  rawToken: string | undefined
): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);

  devFallbackSessions.delete(tokenHash);
  if (isDatabaseConfigured()) {
    await dbRevokeAdminSessionByHash(tokenHash).catch(() => {});
  }
}

export async function revokeAllAdminSessions(): Promise<void> {
  devFallbackSessions.clear();
  if (isDatabaseConfigured()) {
    await dbRevokeAllAdminSessions().catch(() => {});
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSession(token);
}

/**
 * Strict CSRF / Same-Origin protection for all state-changing admin requests.
 * Requires Origin or Referer header to match the request Host.
 */
export function isSameOriginRequest(request: NextRequest): boolean {
  const host = request.headers.get("host");
  if (!host) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  return false;
}

export async function checkLoginRateLimit(key: string): Promise<RateLimitResult> {
  return checkAtomicRateLimit(
    `admin_login:${key}`,
    LOGIN_RATE_MAX_ATTEMPTS,
    LOGIN_RATE_WINDOW_SECONDS
  );
}

export async function resetLoginRateLimit(key: string): Promise<void> {
  await resetAtomicRateLimit(`admin_login:${key}`);
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_ABSOLUTE_TTL_SECONDS,
};
