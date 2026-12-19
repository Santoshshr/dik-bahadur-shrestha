import "server-only";
import crypto from "crypto";
import type { NextRequest } from "next/server";
import { getClientIp } from "./api-security";
import { dbQuery, isDatabaseConfigured } from "./db";
import { assertServerRuntime } from "./server-env";

assertServerRuntime("security-audit");

export type SecurityAuditOutcome = "success" | "failure" | "blocked";

export type SecurityAuditEventType =
  | "admin_login_success"
  | "admin_login_failed"
  | "admin_login_rate_limited"
  | "admin_mfa_replay_blocked"
  | "admin_mfa_enrolled"
  | "admin_mfa_recovery_used"
  | "admin_mfa_recovery_rotated"
  | "admin_password_reset_requested"
  | "admin_password_reset_rate_limited"
  | "admin_password_reset_failed"
  | "admin_password_reset_completed"
  | "admin_logout"
  | "admin_access_denied"
  | "admin_csrf_blocked"
  | "venture_created"
  | "venture_updated"
  | "venture_deleted"
  | "ventures_reordered"
  | "project_created"
  | "project_updated"
  | "project_deleted"
  | "projects_reordered"
  | "skill_created"
  | "skill_updated"
  | "skill_deleted"
  | "skills_reordered"
  | "content_updated"
  | "media_uploaded"
  | "media_deleted"
  | "media_orphans_cleaned"
  | "contact_rate_limited"
  | "contact_submitted";

export interface SecurityAuditEntry {
  id: string;
  eventType: SecurityAuditEventType | string;
  outcome: SecurityAuditOutcome;
  actor: string;
  ipHash: string;
  userAgent: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
}

/**
 * Note on append-only guarantees:
 * This module intentionally exposes only INSERT and SELECT operations (no UPDATE/DELETE).
 * Application-level append-only discipline is a defense-in-depth layer, NOT a hard
 * security boundary on its own—an attacker who compromises DB credentials with
 * full table privileges could still alter rows. True immutability requires revoking
 * UPDATE and DELETE on `security_audit_logs` from the application PostgreSQL role
 * (see SECURITY.md in Phase 4).
 */

const REDACTED_KEY_RE =
  /pass(word)?|secret|token|cookie|auth|api[_-]?key|totp|otp|code|message|body|email|content|authorization|credential/i;

const MAX_MEMORY_ENTRIES = 200;
const memoryAuditLog: SecurityAuditEntry[] = [];

function hashClientIp(ip: string): string {
  const normalized = ip.trim();
  if (!normalized) return "";
  const salt = process.env.ADMIN_SESSION_SECRET || "local-audit-salt";
  return crypto
    .createHmac("sha256", salt)
    .update(`audit-ip:${normalized}`)
    .digest("hex")
    .slice(0, 24);
}

function sanitizeMetadata(
  input?: Record<string, unknown>
): Record<string, string | number | boolean> {
  if (!input) return {};
  const out: Record<string, string | number | boolean> = {};
  const entries = Object.entries(input).slice(0, 12);
  for (const [key, value] of entries) {
    const cleanKey = key.slice(0, 48);
    if (REDACTED_KEY_RE.test(cleanKey)) {
      out[cleanKey] = "[redacted]";
      continue;
    }
    if (typeof value === "string") {
      out[cleanKey] = value.slice(0, 160);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      out[cleanKey] = value;
    } else if (typeof value === "boolean") {
      out[cleanKey] = value;
    }
  }
  return out;
}

export async function recordSecurityEvent(input: {
  eventType: SecurityAuditEventType;
  outcome: SecurityAuditOutcome;
  actor?: "admin" | "anonymous";
  request?: NextRequest;
  clientIp?: string;
  userAgent?: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const ip = input.clientIp ?? (input.request ? getClientIp(input.request) : "");
  const ipHash = hashClientIp(ip);
  const userAgent = (
    input.userAgent ??
    input.request?.headers.get("user-agent") ??
    ""
  ).slice(0, 200);
  const actor = input.actor ?? "anonymous";
  const targetType = (input.targetType ?? "").slice(0, 48);
  const targetId = (input.targetId ?? "").slice(0, 120);
  const metadata = sanitizeMetadata(input.metadata);

  if (!isDatabaseConfigured()) {
    memoryAuditLog.unshift({
      id: crypto.randomUUID(),
      eventType: input.eventType,
      outcome: input.outcome,
      actor,
      ipHash,
      userAgent,
      targetType,
      targetId,
      metadata,
      createdAt: new Date().toISOString(),
    });
    if (memoryAuditLog.length > MAX_MEMORY_ENTRIES) {
      memoryAuditLog.length = MAX_MEMORY_ENTRIES;
    }
    return;
  }

  try {
    await dbQuery(
      `INSERT INTO security_audit_logs (
         event_type, outcome, actor, ip_hash, user_agent, target_type, target_id, metadata
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
      [
        input.eventType,
        input.outcome,
        actor,
        ipHash,
        userAgent,
        targetType,
        targetId,
        JSON.stringify(metadata),
      ]
    );
  } catch {
    // Fail-safe: never block primary requests or leak DB/secret details if audit table is unavailable.
  }
}

export async function listSecurityAuditLogs(limit = 50): Promise<{
  logs: SecurityAuditEntry[];
  storage: "postgres" | "memory";
}> {
  const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));

  if (!isDatabaseConfigured()) {
    return {
      logs: memoryAuditLog.slice(0, safeLimit),
      storage: "memory",
    };
  }

  const res = await dbQuery<{
    id: string;
    event_type: string;
    outcome: SecurityAuditOutcome;
    actor: string;
    ip_hash: string;
    user_agent: string;
    target_type: string;
    target_id: string;
    metadata: Record<string, string | number | boolean> | null;
    created_at: Date | string;
  }>(
    `SELECT id, event_type, outcome, actor, ip_hash, user_agent,
            target_type, target_id, metadata, created_at
     FROM security_audit_logs
     ORDER BY created_at DESC
     LIMIT $1`,
    [safeLimit]
  );

  return {
    storage: "postgres",
    logs: res.rows.map((row) => ({
      id: row.id,
      eventType: row.event_type,
      outcome: row.outcome,
      actor: row.actor,
      ipHash: row.ip_hash,
      userAgent: row.user_agent,
      targetType: row.target_type,
      targetId: row.target_id,
      metadata: row.metadata ?? {},
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    })),
  };
}

