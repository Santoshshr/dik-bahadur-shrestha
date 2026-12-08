"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="bg-[var(--surface-page)]">
      <div className="mx-auto flex min-h-[60vh] max-w-[1360px] flex-col justify-center px-5 py-24 sm:px-8 lg:px-12">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          Unexpected Error
        </p>
        <h1 className="mt-4 max-w-2xl font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
          Something went wrong while loading this page.
        </h1>
        <div className="mt-8">
          <button
            type="button"
            onClick={reset}
            className="border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--surface-btn-text)] transition-colors hover:bg-transparent hover:text-[var(--ink-primary)]"
          >
            Try Again
          </button>
        </div>
      </div>
    </section>
  );
}

