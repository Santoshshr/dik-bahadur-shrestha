import { dbQuery, isDatabaseConfigured } from "../../db";
import { isProductionEnvironment } from "../../server-env";

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

// Local development fallback when DATABASE_URL is not configured yet
const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

function checkMemoryRateLimit(
  key: string,
  maxAttempts: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now();
  const entry = memoryBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true };
  }
  if (entry.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  entry.count += 1;
  return { allowed: true };
}

/**
 * Atomic PostgreSQL-backed rate limiter safe across Vercel serverless instances.
 * Falls back to in-memory limiting only when DATABASE_URL is not configured.
 */
export async function checkAtomicRateLimit(
  key: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  if (!isDatabaseConfigured()) {
    if (isProductionEnvironment()) {
      return { allowed: false, retryAfterSeconds: 60 };
    }
    return checkMemoryRateLimit(key, maxAttempts, windowSeconds);
  }

  try {
    const res = await dbQuery<{ count: number; retry_after: number }>(
      `INSERT INTO rate_limits (key, count, reset_at)
       VALUES ($1, 1, NOW() + make_interval(secs => $2))
       ON CONFLICT (key) DO UPDATE
         SET count = CASE
               WHEN rate_limits.reset_at <= NOW() THEN 1
               ELSE rate_limits.count + 1
             END,
             reset_at = CASE
               WHEN rate_limits.reset_at <= NOW() THEN NOW() + make_interval(secs => $2)
               ELSE rate_limits.reset_at
             END
       RETURNING count, GREATEST(1, CEIL(EXTRACT(EPOCH FROM (reset_at - NOW()))))::int AS retry_after`,
      [key, windowSeconds]
    );

    const row = res.rows[0];
    if (!row) return { allowed: true };
    if (row.count > maxAttempts) {
      return { allowed: false, retryAfterSeconds: row.retry_after };
    }
    return { allowed: true };
  } catch {
    if (isProductionEnvironment()) {
      return { allowed: false, retryAfterSeconds: 60 };
    }
    return checkMemoryRateLimit(key, maxAttempts, windowSeconds);
  }
}

export async function resetAtomicRateLimit(key: string): Promise<void> {
  memoryBuckets.delete(key);
  if (!isDatabaseConfigured()) return;
  try {
    await dbQuery("DELETE FROM rate_limits WHERE key = $1", [key]);
  } catch {
    // Ignore if table not yet migrated
  }
}
