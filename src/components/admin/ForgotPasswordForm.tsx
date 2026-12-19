"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Lock, Mail } from "lucide-react";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const inputClass =
  "w-full border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 1 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${basePath}/api/admin/password-reset/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to process recovery request.");
        return;
      }
      setMessage(
        data.message ||
          "If that email is registered for Super Admin access, a password reset link has been sent."
      );
      setCooldown(60);
    } catch {
      setError("Network error while requesting password reset.");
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
            Super Admin Recovery
          </span>
          <p className="mt-4 text-xs leading-relaxed text-[var(--ink-muted)]">
            Enter your registered Super Admin email address to receive a single-use, 15-minute password reset link. Existing MFA remains required for sign-in.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="recovery-email"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]"
            >
              Registered Admin Email
            </label>
            <input
              id="recovery-email"
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@domain.com"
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

          {message && (
            <div
              role="status"
              className="border border-[var(--line-strong)] bg-[var(--surface-subtle)] px-3.5 py-3 text-xs leading-relaxed text-[var(--ink-primary)]"
            >
              <p className="inline-flex items-center gap-1.5 font-semibold">
                <Mail size={13} aria-hidden="true" />
                Check your inbox
              </p>
              <p className="mt-1 text-[var(--ink-muted)]">{message}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || cooldown > 0}
            className="w-full border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--surface-btn-text)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading
              ? "Sending..."
              : cooldown > 0
                ? `Resend available in ${cooldown}s`
                : message
                  ? "Resend Reset Link"
                  : "Send Reset Link"}
          </button>
        </form>

        <div className="mt-8 flex items-center justify-between border-t border-[var(--line-primary)] pt-5 text-xs text-[var(--ink-muted)]">
          <a href={`${basePath}/admin`} className="hover:text-[var(--ink-primary)]">
            ← Back to Admin Login
          </a>
        </div>
      </div>
    </div>
  );
}

