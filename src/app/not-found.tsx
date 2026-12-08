import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <section className="bg-[var(--surface-page)]">
      <div className="mx-auto flex min-h-[65vh] max-w-[1360px] flex-col justify-center px-5 py-24 sm:px-8 lg:px-12">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          404 · Page Not Found
        </p>
        <h1 className="mt-5 max-w-2xl font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl">
          The page you are looking for does not exist.
        </h1>
        <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--ink-secondary)]">
          This page may have been moved or removed. Go back to the homepage to
          keep browsing.
        </p>
        <div className="mt-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--surface-btn-text)] transition-colors hover:bg-transparent hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Return Home
          </Link>
        </div>
      </div>
    </section>
  );
}

