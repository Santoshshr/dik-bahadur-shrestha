"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
  companyWebsite: string; // Honeypot spam trap
}

const initialForm: FormState = {
  name: "",
  email: "",
  subject: "",
  message: "",
  companyWebsite: "",
};

const fieldClass =
  "w-full border border-[var(--line-primary)] bg-[var(--surface-page)] px-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--line-strong)] focus:outline-none";

const labelClass =
  "mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]";

export function ContactForm() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setError("Please fill out all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${basePath}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send message right now.");
        return;
      }
      setSuccess(
        data.message || "Thank you. Your message has been sent."
      );
      setForm(initialForm);
    } catch {
      setError("Could not send your message. Please try again or email directly.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Honeypot field hidden from human visitors */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="companyWebsite">Company Website</label>
        <input
          id="companyWebsite"
          name="companyWebsite"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.companyWebsite}
          onChange={(e) => setForm((prev) => ({ ...prev, companyWebsite: e.target.value }))}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={labelClass}>
            Name *
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            placeholder="Your full name"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="contact-email" className={labelClass}>
            Email *
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            className={fieldClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className={labelClass}>
          Subject *
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          required
          placeholder="Project, partnership, or general inquiry"
          value={form.subject}
          onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="contact-message" className={labelClass}>
          Message *
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          required
          placeholder="Tell me a bit about your project or how we can work together."
          value={form.message}
          onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
          className={fieldClass}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 border border-[var(--line-strong)] bg-[var(--surface-page)] px-4 py-3 text-sm text-[var(--ink-primary)]"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="group inline-flex items-center gap-3 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-7 py-4 text-sm font-semibold tracking-[0.02em] text-[var(--surface-btn-text)] transition-colors hover:bg-transparent hover:text-[var(--ink-primary)] disabled:opacity-50"
      >
        {submitting ? "Sending message..." : "Send Message"}
        <ArrowRight
          size={16}
          className="transition-transform duration-300 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </button>
    </form>
  );
}
