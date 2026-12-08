export default function Loading() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-[1360px] items-center justify-center px-5 py-24 sm:px-8 lg:px-12">
      <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        <span className="h-2 w-2 animate-pulse bg-[var(--ink-primary)]" />
        Loading
      </div>
    </div>
  );
}

