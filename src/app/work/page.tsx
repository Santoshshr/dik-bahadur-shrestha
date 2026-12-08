import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getPublishedVentures } from "../../lib/ventures-store";
import { Reveal } from "../../components/editorial/Reveal";
import { EditorialFrame } from "../../components/editorial/EditorialFrame";
import { ContactBanner } from "../../components/editorial/ContactBanner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Work",
  description:
    "Explore businesses and digital products built by Santosh Shrestha.",
  alternates: { canonical: "/work" },
};

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default async function WorkPage() {
  const ventures = await getPublishedVentures();

  return (
    <>
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 pt-16 pb-14 sm:px-8 lg:px-12 lg:pt-24 lg:pb-20">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              Selected Work
            </p>
            <h1 className="mt-4 max-w-4xl font-display text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl">
              Products and businesses built to{" "}
              <span className="font-serif-editorial italic font-normal">
                work in the real world.
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              Explore my businesses and projects below.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          {ventures.length === 0 ? (
            <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-12 text-center text-sm text-[var(--ink-muted)]">
              No published ventures yet.
            </div>
          ) : (
            <div className="space-y-20 lg:space-y-28">
              {ventures.map((venture, idx) => {
                const monogram = getMonogram(venture.name);
                return (
                  <Reveal key={venture.id} delay={idx * 0.05}>
                    <article className="grid grid-cols-1 gap-8 border-b border-[var(--line-primary)] pb-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:pb-24 last:border-b-0">
                      <div
                        className={`lg:col-span-7 ${
                          idx % 2 === 1 ? "lg:order-2" : ""
                        }`}
                      >
                        <Link
                          href={`/ventures/${venture.slug}`}
                          className="block focus-visible:outline-2 focus-visible:outline-[var(--ink-primary)]"
                        >
                          <EditorialFrame
                            code={`${monogram} / ${String(idx + 1).padStart(2, "0")}`}
                            label={venture.name}
                            caption={
                              venture.coverImageUrl
                                ? `${venture.name} — ${venture.industry}`
                                : venture.industry
                            }
                            imageSrc={venture.coverImageUrl || undefined}
                            alt={`${venture.name} preview`}
                            aspectClass="aspect-[16/10]"
                            dark={idx % 2 === 1}
                          />
                        </Link>
                      </div>

                      <div
                        className={`lg:col-span-5 ${
                          idx % 2 === 1 ? "lg:order-1" : ""
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
                          <span className="text-[var(--ink-muted)]">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="text-[var(--line-primary)]">/</span>
                          <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
                            {venture.status}
                          </span>
                          {venture.featured && (
                            <span className="border border-[var(--line-strong)] px-2.5 py-0.5 text-[var(--ink-primary)]">
                              Featured
                            </span>
                          )}
                        </div>

                        <div className="mt-5 flex items-center gap-4">
                          {venture.logoUrl ? (
                            <img
                              src={venture.logoUrl}
                              alt={`${venture.name} logo`}
                              className="h-12 w-auto max-w-[130px] shrink-0 border border-[var(--line-primary)] bg-[var(--surface-subtle)] object-contain p-1.5"
                            />
                          ) : (
                            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--surface-btn)] bg-[var(--surface-btn)] font-display text-sm font-bold tracking-wider text-[var(--surface-btn-text)]">
                              {monogram}
                            </span>
                          )}
                          <div>
                            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                              {venture.industry}
                            </p>
                            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                              <Link
                                href={`/ventures/${venture.slug}`}
                                className="inline-flex items-center gap-2 hover:opacity-75"
                              >
                                {venture.name}
                                <ArrowUpRight size={24} aria-hidden="true" />
                              </Link>
                            </h2>
                          </div>
                        </div>

                        <p className="mt-5 text-base leading-relaxed text-[var(--ink-secondary)]">
                          {venture.shortDescription}
                        </p>

                        <p className="mt-5 text-sm text-[var(--ink-muted)]">
                          <strong className="font-semibold text-[var(--ink-body)]">
                            Role:
                          </strong>{" "}
                          {venture.role}
                        </p>

                        {venture.technologyStack.length > 0 && (
                          <div className="mt-6 flex flex-wrap gap-2">
                            {venture.technologyStack.map((tech) => (
                              <span
                                key={tech}
                                className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs text-[var(--ink-body)]"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-8">
                          <Link
                            href={`/ventures/${venture.slug}`}
                            className="group inline-flex items-center gap-2 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--surface-btn-text)] transition-colors hover:bg-transparent hover:text-[var(--ink-primary)]"
                          >
                            View Venture Details
                            <ArrowRight
                              size={14}
                              className="transition-transform duration-300 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <ContactBanner />
    </>
  );
}
