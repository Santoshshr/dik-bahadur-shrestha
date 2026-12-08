import "server-only";
import crypto from "node:crypto";
import { dbQuery, isDatabaseConfigured, withTransaction } from "../../db";
import { assertServerRuntime, getOptionalServerEnv } from "../../server-env";
import { verifyRecoveryCodeHash } from "../../totp";

assertServerRuntime("db/repositories/mfa");

export interface AdminMfaRecord {
  enabled: boolean;
  encryptedSecret: string | null;
  recoveryCodeHashes: string[];
  lastTotpStep: number | null;
  updatedAt: string | null;
}

const MFA_ENC_PREFIX = "aes256gcm:v1:";

function deriveMfaEncryptionKey(): Buffer | null {
  const secret = getOptionalServerEnv("ADMIN_SESSION_SECRET");
  if (!secret || secret.length < 16) return null;
  return crypto
    .createHmac("sha256", secret)
    .update("portfolio-admin-mfa-secret-key-v1")
    .digest();
}

export function encryptMfaSecret(base32Secret: string): string {
  const key = deriveMfaEncryptionKey();
  if (!key) {
    throw new Error(
      "Server configuration error: ADMIN_SESSION_SECRET is required to encrypt MFA secrets."
    );
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(base32Secret.trim(), "utf-8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${MFA_ENC_PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
}

export function decryptMfaSecret(encrypted: string): string | null {
  if (!encrypted.startsWith(MFA_ENC_PREFIX)) return null;
  const key = deriveMfaEncryptionKey();
  if (!key) return null;
  const rest = encrypted.slice(MFA_ENC_PREFIX.length);
  const parts = rest.split(":");
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], "hex");
    const tag = Buffer.from(parts[1], "hex");
    const ciphertext = Buffer.from(parts[2], "hex");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plain.toString("utf-8");
  } catch {
    return null;
  }
}

export async function dbGetAdminMfaSettings(): Promise<AdminMfaRecord | null> {
  if (!isDatabaseConfigured()) return null;
  const res = await dbQuery<{
    enabled: boolean;
    encrypted_secret: string | null;
    recovery_code_hashes: unknown;
    last_totp_step: string | number | null;
    updated_at: Date | string | null;
  }>(
    `SELECT enabled, encrypted_secret, recovery_code_hashes, last_totp_step, updated_at
     FROM admin_mfa_settings
     WHERE id = 1`
  );
  const row = res.rows[0];
  if (!row) return null;
  const hashes = Array.isArray(row.recovery_code_hashes)
    ? row.recovery_code_hashes.filter((h): h is string => typeof h === "string")
    : [];
  const stepNum =
    row.last_totp_step !== null && row.last_totp_step !== undefined
      ? Number(row.last_totp_step)
      : null;

  return {
    enabled: Boolean(row.enabled),
    encryptedSecret: row.encrypted_secret,
    recoveryCodeHashes: hashes,
    lastTotpStep: Number.isFinite(stepNum) ? stepNum : null,
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : row.updated_at
          ? String(row.updated_at)
          : null,
  };
}

export async function dbSaveAdminMfaEnrollment(input: {
  base32Secret: string;
  recoveryCodeHashes: string[];
}): Promise<void> {
  const encryptedSecret = encryptMfaSecret(input.base32Secret);
  await dbQuery(
    `INSERT INTO admin_mfa_settings (id, enabled, encrypted_secret, recovery_code_hashes, last_totp_step)
     VALUES (1, TRUE, $1, $2::jsonb, NULL)
     ON CONFLICT (id) DO UPDATE
       SET enabled = TRUE,
           encrypted_secret = EXCLUDED.encrypted_secret,
           recovery_code_hashes = EXCLUDED.recovery_code_hashes,
           last_totp_step = NULL`,
    [encryptedSecret, JSON.stringify(input.recoveryCodeHashes)]
  );
}

export async function dbUpdateAdminRecoveryCodes(
  recoveryCodeHashes: string[]
): Promise<void> {
  await dbQuery(
    `INSERT INTO admin_mfa_settings (id, enabled, recovery_code_hashes)
     VALUES (1, FALSE, $1::jsonb)
     ON CONFLICT (id) DO UPDATE
       SET recovery_code_hashes = EXCLUDED.recovery_code_hashes`,
    [JSON.stringify(recoveryCodeHashes)]
  );
}

/**
 * Atomically records a consumed RFC 6238 TOTP time-step so a 6-digit code
 * cannot be replayed within the same 30-second step or earlier window.
 * Returns true if the step was fresh and consumed; false if replayed.
 */
export async function dbConsumeTotpStepAtomically(
  matchedStep: number
): Promise<boolean> {
  const res = await dbQuery<{ last_totp_step: string | number }>(
    `INSERT INTO admin_mfa_settings (id, enabled, last_totp_step)
     VALUES (1, FALSE, $1)
     ON CONFLICT (id) DO UPDATE
       SET last_totp_step = $1
       WHERE admin_mfa_settings.last_totp_step IS NULL
          OR admin_mfa_settings.last_totp_step < $1
     RETURNING last_totp_step`,
    [matchedStep]
  );
  return Boolean(res.rows[0]);
}

/**
 * Atomically verifies and consumes a single-use scrypt-hashed recovery code
 * inside a row-locked transaction.
 */
export async function dbConsumeRecoveryCodeAtomically(
  candidateCode: string
): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  return withTransaction(async (client) => {
    const res = await client.query<{ recovery_code_hashes: unknown }>(
      `SELECT recovery_code_hashes
       FROM admin_mfa_settings
       WHERE id = 1
       FOR UPDATE`
    );
    const row = res.rows[0];
    if (!row || !Array.isArray(row.recovery_code_hashes)) {
      return false;
    }

    const hashes = row.recovery_code_hashes.filter(
      (h): h is string => typeof h === "string"
    );
    const matchIndex = hashes.findIndex((hash) =>
      verifyRecoveryCodeHash(candidateCode, hash)
    );
    if (matchIndex === -1) {
      return false;
    }

    const remaining = hashes.filter((_, idx) => idx !== matchIndex);
    await client.query(
      `UPDATE admin_mfa_settings
       SET recovery_code_hashes = $1::jsonb
       WHERE id = 1`,
      [JSON.stringify(remaining)]
    );
    return true;
  });
}

