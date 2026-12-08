import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getPublishedVentures } from "../../lib/ventures-store";
import type { ManagedVenture } from "../../types/venture";
import { Reveal } from "../../components/editorial/Reveal";
import { EditorialFrame } from "../../components/editorial/EditorialFrame";
import { ContactBanner } from "../../components/editorial/ContactBanner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ventures",
  description:
    "Businesses and digital ventures founded by Santosh Shrestha across e-commerce, business software, and food technology.",
  alternates: { canonical: "/ventures" },
};

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function VentureShowcaseCard({
  venture,
  index,
}: {
  venture: ManagedVenture;
  index: number;
}) {
  const monogram = getMonogram(venture.name);

  return (
    <Reveal delay={index * 0.05}>
      <article className="grid grid-cols-1 gap-8 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6 transition-colors duration-200 hover:border-[var(--line-strong)] sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line-primary)] pb-6">
              <div className="flex items-center gap-4">
                {venture.logoUrl ? (
                  <img
                    src={venture.logoUrl}
                    alt={`${venture.name} logo`}
                    className="h-14 w-auto max-w-[140px] border border-[var(--line-primary)] bg-[var(--surface-subtle)] object-contain p-2"
                  />
                ) : (
                  <span className="inline-flex h-14 w-14 items-center justify-center border border-[var(--surface-btn)] bg-[var(--surface-btn)] font-display text-base font-bold tracking-wider text-[var(--surface-btn-text)]">
                    {monogram}
                  </span>
                )}
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    {venture.industry}
                  </p>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                    <Link
                      href={`/ventures/${venture.slug}`}
                      className="hover:opacity-75"
                    >
                      {venture.name}
                    </Link>
                  </h2>
                </div>
              </div>

              <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-body)]">
                {venture.status}
              </span>
            </div>

            <p className="mt-6 text-base leading-[1.75] text-[var(--ink-secondary)]">
              {venture.shortDescription}
            </p>

            {venture.businessModel && (
              <p className="mt-4 text-xs text-[var(--ink-muted)]">
                <strong className="font-semibold uppercase tracking-[0.1em] text-[var(--ink-body)]">
                  Business Model:
                </strong>{" "}
                {venture.businessModel}
              </p>
            )}

            {venture.technologyStack.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {venture.technologyStack.slice(0, 6).map((tech) => (
                  <span
                    key={tech}
                    className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs text-[var(--ink-body)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line-primary)] pt-6">
            <span className="text-xs text-[var(--ink-muted)]">
              <strong className="font-semibold text-[var(--ink-body)]">Role:</strong>{" "}
              {venture.role}
            </span>

            <div className="flex items-center gap-5">
              <Link
                href={`/ventures/${venture.slug}`}
                className="editorial-link text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-primary)]"
              >
                View Venture
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
              {venture.websiteUrl && (
                <a
                  href={venture.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-link text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-primary)]"
                >
                  Website
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Link href={`/ventures/${venture.slug}`} className="block">
            <EditorialFrame
              code={`VENTURE / ${monogram}`}
              label={venture.name}
              caption={
                venture.coverImageUrl
                  ? `${venture.name} — ${venture.industry}`
                  : "Brand & product visual pending upload"
              }
              imageSrc={venture.coverImageUrl || undefined}
              alt={`${venture.name} visual`}
              aspectClass="aspect-[4/3]"
              dark={index % 2 === 1}
            />
          </Link>
        </div>
      </article>
    </Reveal>
  );
}

export default async function VenturesPage() {
  const ventures = await getPublishedVentures();
  const featured = ventures.filter((v) => v.featured);
  const others = ventures.filter((v) => !v.featured);

  return (
    <>
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 pt-16 pb-14 sm:px-8 lg:px-12 lg:pt-24 lg:pb-20">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              Ventures
            </p>
            <h1 className="mt-4 max-w-4xl font-display text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl">
              Independent businesses built to{" "}
              <span className="font-serif-editorial italic font-normal">
                grow over time.
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              Explore the businesses I am building across online retail, business
              software, and restaurant technology.
            </p>
          </Reveal>
        </div>
      </section>

      {ventures.length === 0 ? (
        <section className="bg-[var(--surface-page)]">
          <div className="mx-auto max-w-[1360px] px-5 py-24 text-center sm:px-8 lg:px-12">
            <p className="text-sm text-[var(--ink-muted)]">
              No published ventures yet.
            </p>
          </div>
        </section>
      ) : (
        <>
          {featured.length > 0 && (
            <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
              <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
                <p className="mb-10 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                  Featured Ventures
                </p>
                <div className="space-y-12 lg:space-y-16">
                  {featured.map((venture, idx) => (
                    <VentureShowcaseCard
                      key={venture.id}
                      venture={venture}
                      index={idx}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          {others.length > 0 && (
            <section className="bg-[var(--surface-subtle)]">
              <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
                <p className="mb-10 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                  {featured.length > 0 ? "More Ventures" : "All Ventures"}
                </p>
                <div className="space-y-12 lg:space-y-16">
                  {others.map((venture, idx) => (
                    <VentureShowcaseCard
                      key={venture.id}
                      venture={venture}
                      index={idx}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      <ContactBanner />
    </>
  );
}
