import { dbQuery } from "../../db";

export async function dbCreateAdminSession(input: {
  tokenHash: string;
  credentialFingerprint: string;
  absoluteTtlSeconds: number;
  ipHash: string;
  userAgent: string;
}): Promise<void> {
  await dbQuery(
    `INSERT INTO admin_sessions (
       token_hash, credential_fingerprint, ip_hash, user_agent, expires_at
     ) VALUES ($1, $2, $3, $4, NOW() + make_interval(secs => $5))`,
    [
      input.tokenHash,
      input.credentialFingerprint,
      input.ipHash,
      input.userAgent.slice(0, 250),
      input.absoluteTtlSeconds,
    ]
  );
}

/**
 * Atomically validates that a session exists, is not revoked, has not exceeded
 * its 24h absolute lifetime or 60m idle timeout, and matches the current
 * credential fingerprint. Updates last_seen_at on valid requests.
 */
export async function dbValidateAndTouchAdminSession(input: {
  tokenHash: string;
  credentialFingerprint: string;
  idleTimeoutSeconds: number;
}): Promise<boolean> {
  const res = await dbQuery<{ id: string }>(
    `UPDATE admin_sessions
     SET last_seen_at = NOW()
     WHERE token_hash = $1
       AND credential_fingerprint = $2
       AND revoked_at IS NULL
       AND expires_at > NOW()
       AND last_seen_at > NOW() - make_interval(secs => $3)
     RETURNING id`,
    [input.tokenHash, input.credentialFingerprint, input.idleTimeoutSeconds]
  );
  return Boolean(res.rows[0]);
}

export async function dbRevokeAdminSessionByHash(tokenHash: string): Promise<void> {
  await dbQuery(
    `UPDATE admin_sessions
     SET revoked_at = NOW()
     WHERE token_hash = $1 AND revoked_at IS NULL`,
    [tokenHash]
  );
}

export async function dbRevokeAllAdminSessions(): Promise<void> {
  await dbQuery(
    "UPDATE admin_sessions SET revoked_at = NOW() WHERE revoked_at IS NULL"
  );
}

export async function dbPruneExpiredAdminSessions(): Promise<void> {
  await dbQuery(
    `DELETE FROM admin_sessions
     WHERE expires_at < NOW() - INTERVAL '7 days'
        OR (revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '7 days')`
  );
}

