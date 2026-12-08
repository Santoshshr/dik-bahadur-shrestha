import crypto from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(encoded: string): Buffer {
  const clean = encoded.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) {
      throw new Error("Invalid Base32 character in TOTP secret.");
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

export function buildTotpUri(input: {
  secret: string;
  accountName: string;
  issuer?: string;
}): string {
  const issuer = input.issuer || "Santosh Portfolio Admin";
  const label = encodeURIComponent(`${issuer}:${input.accountName}`);
  const params = new URLSearchParams({
    secret: input.secret,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

function computeHotp(secretBuffer: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", secretBuffer).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

/**
 * Verifies a 6-digit RFC 6238 TOTP code using constant-time comparison
 * with configurable ±window step tolerance (default ±1 = ±30s).
 * Returns the matched integer time-step for replay protection, or null if invalid.
 */
export function verifyTotpCodeWithStep(
  base32Secret: string,
  candidateCode: string,
  window = 1
): number | null {
  const normalized = candidateCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(normalized)) return null;

  let secretBuffer: Buffer;
  try {
    secretBuffer = base32Decode(base32Secret);
  } catch {
    return null;
  }

  const currentStep = Math.floor(Date.now() / 1000 / TOTP_STEP_SECONDS);
  const candidateBuf = Buffer.from(normalized, "utf-8");
  let matchedStep: number | null = null;

  for (let delta = -window; delta <= window; delta++) {
    const step = currentStep + delta;
    const expected = computeHotp(secretBuffer, step);
    if (crypto.timingSafeEqual(candidateBuf, Buffer.from(expected, "utf-8"))) {
      matchedStep = step;
    }
  }

  return matchedStep;
}

export function verifyTotpCode(
  base32Secret: string,
  candidateCode: string,
  window = 1
): boolean {
  return verifyTotpCodeWithStep(base32Secret, candidateCode, window) !== null;
}

const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(8);
    let raw = "";
    for (const byte of bytes) {
      raw += RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}`);
  }
  return codes;
}

export function hashRecoveryCode(code: string): string {
  const normalized = normalizeRecoveryCode(code);
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(normalized, salt, 32);
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

export function verifyRecoveryCodeHash(code: string, storedHash: string): boolean {
  const normalized = normalizeRecoveryCode(code);
  if (normalized.length < 8) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  try {
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");
    const derived = crypto.scryptSync(normalized, salt, expected.length);
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

