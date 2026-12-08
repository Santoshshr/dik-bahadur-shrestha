interface EditorialFrameProps {
  code: string;
  label: string;
  caption?: string;
  imageSrc?: string;
  alt?: string;
  aspectClass?: string;
  dark?: boolean;
}

export function EditorialFrame({
  code,
  label,
  caption,
  imageSrc,
  alt,
  aspectClass = "aspect-[16/10]",
  dark = false,
}: EditorialFrameProps) {
  if (imageSrc) {
    return (
      <figure className="group overflow-hidden border border-[var(--line-primary)] bg-[var(--surface-subtle)]">
        <div className={`relative w-full overflow-hidden ${aspectClass}`}>
          <img
            src={imageSrc}
            alt={alt || label}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </div>
        {caption && (
          <figcaption className="border-t border-[var(--line-primary)] bg-[var(--surface-elevated)] px-4 py-3 text-xs text-[var(--ink-muted)]">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <div
      className={`group relative flex w-full flex-col justify-between overflow-hidden border p-6 transition-colors duration-300 sm:p-8 ${aspectClass} ${
        dark
          ? "border-[#262626] bg-[#0D0D0D] text-white dark:border-[#2E2E2E] dark:bg-[#161616]"
          : "border-[var(--line-primary)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
      }`}
    >
      {/* Subtle Swiss architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage: dark
            ? "linear-gradient(to right, #222222 1px, transparent 1px), linear-gradient(to bottom, #222222 1px, transparent 1px)"
            : "linear-gradient(to right, var(--grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative z-10 flex items-center justify-between text-[11px] font-medium tracking-[0.16em] uppercase text-[var(--ink-muted)]">
        <span>{code}</span>
        <span>Preview</span>
      </div>

      <div className="relative z-10 my-auto py-6">
        <p
          className={`font-display text-2xl font-semibold tracking-tight sm:text-3xl ${
            dark ? "text-white" : "text-[var(--ink-primary)]"
          }`}
        >
          {label}
        </p>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-current/15 pt-4 text-xs text-[var(--ink-muted)]">
        <span>{caption || "Visual asset pending verified capture"}</span>
      </div>
    </div>
  );
}
