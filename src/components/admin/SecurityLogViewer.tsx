"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { KeyRound, RefreshCw, Shield } from "lucide-react";

interface AuditLogEntry {
  id: string;
  eventType: string;
  outcome: "success" | "failure" | "blocked";
  actor: string;
  ipHash: string;
  userAgent: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
}

interface MfaStatus {
  enabled: boolean;
  source: "database" | "env" | "none";
  recoveryCodesRemaining: number;
  dbConfigured: boolean;
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SecurityLogViewer({
  onUnauthorized,
}: {
  onUnauthorized: () => void;
}) {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [storage, setStorage] = useState<"postgres" | "memory" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // MFA management state
  const [mfaStatus, setMfaStatus] = useState<MfaStatus | null>(null);
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaNotice, setMfaNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [enrollment, setEnrollment] = useState<{
    secret: string;
    otpauthUri: string;
  } | null>(null);
  const [confirmCode, setConfirmCode] = useState("");
  const [rotateCode, setRotateCode] = useState("");
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState<string[] | null>(
    null
  );

  const fetchSecurityData = useCallback(async () => {
    const [logsRes, mfaRes] = await Promise.all([
      fetch(`${basePath}/api/admin/audit-logs?limit=100`, { cache: "no-store" }),
      fetch(`${basePath}/api/admin/mfa`, { cache: "no-store" }),
    ]);
    if (logsRes.status === 401 || mfaRes.status === 401) {
      onUnauthorized();
      return null;
    }
    if (!logsRes.ok) {
      const data = await logsRes.json().catch(() => ({}));
      throw new Error(data.error || "Unable to load security logs.");
    }
    const logsData = await logsRes.json();
    const mfaData = mfaRes.ok ? ((await mfaRes.json()) as MfaStatus) : null;
    return {
      logs: Array.isArray(logsData.logs)
        ? (logsData.logs as AuditLogEntry[])
        : [],
      storage: (logsData.storage === "postgres" ? "postgres" : "memory") as
        | "postgres"
        | "memory",
      mfa: mfaData,
    };
  }, [onUnauthorized]);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSecurityData();
      if (result) {
        setLogs(result.logs);
        setStorage(result.storage);
        if (result.mfa) setMfaStatus(result.mfa);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while loading security logs."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchSecurityData]);

  useEffect(() => {
    let active = true;
    fetchSecurityData()
      .then((result) => {
        if (!active || !result) return;
        setLogs(result.logs);
        setStorage(result.storage);
        if (result.mfa) setMfaStatus(result.mfa);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Network error while loading security logs."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchSecurityData]);

  async function handleStartEnrollment() {
    setMfaBusy(true);
    setMfaNotice(null);
    setFreshRecoveryCodes(null);
    try {
      const res = await fetch(`${basePath}/api/admin/mfa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start_enrollment" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMfaNotice({
          type: "error",
          text: data.error || "Unable to start MFA enrollment.",
        });
        return;
      }
      setEnrollment({ secret: data.secret, otpauthUri: data.otpauthUri });
      setConfirmCode("");
    } catch {
      setMfaNotice({ type: "error", text: "Network error starting MFA enrollment." });
    } finally {
      setMfaBusy(false);
    }
  }

  async function handleConfirmEnrollment(e: FormEvent) {
    e.preventDefault();
    if (!enrollment) return;
    setMfaBusy(true);
    setMfaNotice(null);
    try {
      const res = await fetch(`${basePath}/api/admin/mfa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm_enrollment",
          secret: enrollment.secret,
          totpCode: confirmCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMfaNotice({
          type: "error",
          text: data.error || "Failed to confirm MFA enrollment.",
        });
        return;
      }
      setEnrollment(null);
      setConfirmCode("");
      setFreshRecoveryCodes(
        Array.isArray(data.recoveryCodes) ? data.recoveryCodes : null
      );
      setMfaNotice({
        type: "success",
        text: "MFA enrolled and encrypted in PostgreSQL. Save your one-time recovery codes below now — they will not be shown again.",
      });
      await handleRefresh();
    } catch {
      setMfaNotice({ type: "error", text: "Network error confirming MFA." });
    } finally {
      setMfaBusy(false);
    }
  }

  async function handleRotateRecoveryCodes(e: FormEvent) {
    e.preventDefault();
    setMfaBusy(true);
    setMfaNotice(null);
    try {
      const res = await fetch(`${basePath}/api/admin/mfa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rotate_recovery_codes",
          totpCode: rotateCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMfaNotice({
          type: "error",
          text: data.error || "Failed to rotate recovery codes.",
        });
        return;
      }
      setRotateCode("");
      setFreshRecoveryCodes(
        Array.isArray(data.recoveryCodes) ? data.recoveryCodes : null
      );
      setMfaNotice({
        type: "success",
        text: "Recovery codes rotated. Previous recovery codes are invalidated. Store the new codes securely.",
      });
      await handleRefresh();
    } catch {
      setMfaNotice({ type: "error", text: "Network error rotating recovery codes." });
    } finally {
      setMfaBusy(false);
    }
  }

  return (
    <section aria-label="Security audit log and MFA" className="space-y-8">
      {/* Multi-Factor Authentication Management Card */}
      <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              <KeyRound size={12} />
              Multi-Factor Authentication (TOTP + Single-Use Replay Protection)
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Source:{" "}
              <strong className="text-[var(--ink-primary)]">
                {mfaStatus?.source === "database"
                  ? "PostgreSQL (AES-256-GCM Encrypted)"
                  : mfaStatus?.source === "env"
                    ? "Environment Variable (ADMIN_TOTP_SECRET)"
                    : "Not Enabled"}
              </strong>{" "}
              · Recovery codes remaining:{" "}
              <strong className="text-[var(--ink-primary)]">
                {mfaStatus?.recoveryCodesRemaining ?? 0}
              </strong>
            </p>
          </div>

          {mfaStatus?.dbConfigured && (
            <button
              type="button"
              disabled={mfaBusy}
              onClick={() => void handleStartEnrollment()}
              className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-primary)] hover:border-[var(--line-strong)] disabled:opacity-40"
            >
              {mfaStatus.source === "database"
                ? "Rotate Authenticator Key"
                : "Enroll DB-Backed MFA"}
            </button>
          )}
        </div>

        {mfaNotice && (
          <div
            role={mfaNotice.type === "error" ? "alert" : "status"}
            className={`border px-3.5 py-2.5 text-xs ${
              mfaNotice.type === "success"
                ? "border-[var(--line-strong)] bg-[var(--surface-page)] text-[var(--ink-primary)]"
                : "border-red-400/50 bg-red-500/10 text-red-700 dark:text-red-300"
            }`}
          >
            {mfaNotice.text}
          </div>
        )}

        {enrollment && (
          <form
            onSubmit={handleConfirmEnrollment}
            className="space-y-3 border border-[var(--line-primary)] bg-[var(--surface-page)] p-4"
          >
            <p className="text-xs font-medium text-[var(--ink-primary)]">
              Add this setup key to your authenticator app (Google Authenticator, 1Password, Authy), then enter the 6-digit code to activate:
            </p>
            <div className="space-y-1 font-mono text-xs">
              <p className="break-all text-[var(--ink-primary)]">
                Setup Key: <strong>{enrollment.secret}</strong>
              </p>
              <p className="break-all text-[11px] text-[var(--ink-muted)]">
                URI: {enrollment.otpauthUri}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={confirmCode}
                onChange={(e) =>
                  setConfirmCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="6-digit code"
                className="w-36 border border-[var(--line-primary)] bg-[var(--surface-page)] px-3 py-2 font-mono text-xs tracking-[0.2em] text-[var(--ink-primary)]"
              />
              <button
                type="submit"
                disabled={mfaBusy}
                className="border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--surface-btn-text)] disabled:opacity-40"
              >
                Confirm & Save MFA
              </button>
              <button
                type="button"
                onClick={() => setEnrollment(null)}
                className="px-3 py-2 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {freshRecoveryCodes && freshRecoveryCodes.length > 0 && (
          <div className="border border-[var(--line-strong)] bg-[var(--surface-page)] p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
              One-Time Recovery Codes (Shown Once — Store Offline)
            </p>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-4">
              {freshRecoveryCodes.map((code) => (
                <code
                  key={code}
                  className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-center text-[var(--ink-primary)]"
                >
                  {code}
                </code>
              ))}
            </div>
          </div>
        )}

        {mfaStatus?.dbConfigured && mfaStatus.enabled && !enrollment && (
          <form
            onSubmit={handleRotateRecoveryCodes}
            className="flex flex-wrap items-center gap-2 border-t border-[var(--line-primary)] pt-3"
          >
            <span className="text-xs text-[var(--ink-muted)]">
              Rotate recovery codes (requires current 6-digit TOTP):
            </span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={rotateCode}
              onChange={(e) =>
                setRotateCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="000000"
              className="w-28 border border-[var(--line-primary)] bg-[var(--surface-page)] px-2.5 py-1.5 font-mono text-xs tracking-[0.2em] text-[var(--ink-primary)]"
            />
            <button
              type="submit"
              disabled={mfaBusy}
              className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-primary)] hover:border-[var(--line-strong)] disabled:opacity-40"
            >
              Generate New Codes
            </button>
          </form>
        )}
      </div>

      {/* Security Audit Log Table */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              Read-Only Audit Trail
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
              Security Log
            </h1>
            <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
              Tracks authentication, MFA events, access denials, CSRF blocks, content mutations, and media operations. Secrets and message contents are automatically redacted.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {storage && (
              <span className="inline-flex items-center gap-1.5 border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                <Shield size={12} />
                {storage === "postgres" ? "PostgreSQL" : "Local Memory"}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-primary)] hover:border-[var(--line-strong)] disabled:opacity-40"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="border border-red-400/50 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <div className="overflow-x-auto border border-[var(--line-primary)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line-primary)]">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                    Loading security audit entries...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                    No security events recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((entry) => {
                  const detailPairs = Object.entries(entry.metadata || {})
                    .map(([k, v]) => `${k}=${String(v)}`)
                    .join(" · ");
                  return (
                    <tr
                      key={entry.id}
                      className="bg-[var(--surface-page)] hover:bg-[var(--surface-subtle)]/50"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[var(--ink-muted)]">
                        {formatTimestamp(entry.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-medium text-[var(--ink-primary)]">
                        {entry.eventType}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-block border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                            entry.outcome === "success"
                              ? "border-[var(--line-primary)] text-[var(--ink-primary)]"
                              : "border-red-400/50 bg-red-500/10 text-red-700 dark:text-red-300"
                          }`}
                        >
                          {entry.outcome}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--ink-muted)]">
                        {entry.actor}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 font-mono text-[11px] text-[var(--ink-muted)]">
                        {entry.targetType
                          ? `${entry.targetType}${entry.targetId ? `:${entry.targetId}` : ""}`
                          : "—"}
                      </td>
                      <td className="max-w-[280px] truncate px-4 py-3 font-mono text-[11px] text-[var(--ink-muted)]">
                        {detailPairs || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
