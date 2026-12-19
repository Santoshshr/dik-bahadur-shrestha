import "server-only";
import { dbQuery, isDatabaseConfigured, withTransaction } from "../../db";
import { assertServerRuntime } from "../../server-env";

assertServerRuntime("db/repositories/password-reset");

export async function dbGetActiveAdminPasswordHash(): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    const res = await dbQuery<{ password_hash: string }>(
      "SELECT password_hash FROM admin_credentials WHERE id = 1"
    );
    return res.rows[0]?.password_hash ?? null;
  } catch {
    // Gracefully fall back to env bootstrap hash if migration 0004 is not yet applied
    return null;
  }
}

/**
 * Atomically revokes any previously issued unused reset tokens and stores
 * only the SHA-256 hash of the newly issued 256-bit recovery token.
 */
export async function dbCreatePasswordResetToken(input: {
  tokenHash: string;
  requestedIpHash: string;
  ttlSeconds: number;
}): Promise<void> {
  await withTransaction(async (client) => {
    await client.query(
      `UPDATE admin_password_resets
       SET revoked_at = NOW()
       WHERE used_at IS NULL AND revoked_at IS NULL`
    );
    await client.query(
      `INSERT INTO admin_password_resets (
         token_hash, requested_ip_hash, expires_at
       ) VALUES ($1, $2, NOW() + make_interval(secs => $3))`,
      [input.tokenHash, input.requestedIpHash, input.ttlSeconds]
    );
  });
}

/**
 * Atomically consumes a valid, unused, unrevoked, unexpired reset token,
 * updates the active Super Admin scrypt password hash, and revokes all
 * existing admin sessions in a single database transaction.
 */
export async function dbConsumePasswordResetAndUpdatePassword(input: {
  tokenHash: string;
  newPasswordHash: string;
}): Promise<{ consumed: boolean; reason?: "invalid_or_expired" }> {
  return withTransaction(async (client) => {
    const consumed = await client.query<{ id: string }>(
      `UPDATE admin_password_resets
       SET used_at = NOW()
       WHERE token_hash = $1
         AND used_at IS NULL
         AND revoked_at IS NULL
         AND expires_at > NOW()
       RETURNING id`,
      [input.tokenHash]
    );

    if (!consumed.rows[0]) {
      return { consumed: false, reason: "invalid_or_expired" };
    }

    await client.query(
      `INSERT INTO admin_credentials (id, password_hash)
       VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE
         SET password_hash = EXCLUDED.password_hash`,
      [input.newPasswordHash]
    );

    await client.query(
      `UPDATE admin_sessions
       SET revoked_at = NOW()
       WHERE revoked_at IS NULL`
    );

    return { consumed: true };
  });
}

