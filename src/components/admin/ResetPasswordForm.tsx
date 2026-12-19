"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Lock } from "lucide-react";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const HEX_TOKEN_RE = /^[0-9a-f]{64}$/i;
const inputClass =
  "w-full border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none";

function ResetPasswordInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = (searchParams.get("token") || "").trim();
  const tokenLooksValid = HEX_TOKEN_RE.test(token);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${basePath}/api/admin/password-reset/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      setSuccess(true);
      setTimeout(() => {
        router.replace(`${basePath}/admin`);
      }, 1500);
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--surface-page)] px-5 py-16 text-[var(--ink-primary)]">
      <div className="w-full max-w-md border border-[var(--line-primary)] bg-[var(--surface-page)] p-8 sm:p-10">
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src={`${basePath}/logo.png`}
            alt="Santosh Shrestha"
            className="h-8 w-auto object-contain dark:invert"
          />
          <span className="mt-4 inline-flex items-center gap-1.5 border border-[var(--line-primary)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            <Lock size={11} aria-hidden="true" />
            Set New Password
          </span>
        </div>

        {!tokenLooksValid ? (
          <div className="space-y-4">
            <p
              role="alert"
              className="border border-red-400/50 bg-red-500/10 p-3.5 text-center text-xs text-red-700 dark:text-red-300"
            >
              This password reset link is missing or invalid. Please request a new reset link.
            </p>
            <a
              href={`${basePath}/admin/forgot-password`}
              className="block w-full border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-4 py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[var(--surface-btn-text)] transition-opacity hover:opacity-90"
            >
              Request New Reset Link
            </a>
          </div>
        ) : success ? (
          <div
            role="status"
            className="border border-[var(--line-strong)] bg-[var(--surface-subtle)] p-4 text-center text-xs space-y-2"
          >
            <p className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
              <Check size={14} aria-hidden="true" />
              Password Updated
            </p>
            <p className="text-[var(--ink-muted)]">
              All previous admin sessions have been revoked. Redirecting to Admin Login...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]"
              >
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                required
                autoFocus
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 12 characters"
                className={inputClass}
              />
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                At least 12 characters with uppercase, lowercase, number, and symbol.
              </p>
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={inputClass}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="border border-red-400/50 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--surface-btn-text)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-[var(--line-primary)] pt-5 text-xs text-[var(--ink-muted)]">
          <a href={`${basePath}/admin`} className="hover:text-[var(--ink-primary)]">
            ← Back to Admin Login
          </a>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordForm() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordInner />
    </Suspense>
  );
}

