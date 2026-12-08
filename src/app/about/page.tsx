import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { getFrontendContent } from "../../lib/frontend-content-store";
import { Reveal } from "../../components/editorial/Reveal";
import { EditorialFrame } from "../../components/editorial/EditorialFrame";
import { ContactBanner } from "../../components/editorial/ContactBanner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Santosh Shrestha — Technology Entrepreneur and Product Builder based in Kathmandu, Nepal.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const { profile, about, home } = await getFrontendContent();

  return (
    <>
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 pt-16 pb-20 sm:px-8 lg:px-12 lg:pt-24 lg:pb-28">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              About · {profile.location}
            </p>
            <h1 className="mt-5 max-w-4xl font-display text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl">
              {about.introHeadline}
            </h1>
          </Reveal>

          <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <Reveal delay={0.08}>
                <EditorialFrame
                  code="PORTRAIT / 01"
                  label={profile.name}
                  caption={
                    profile.portraitUrl
                      ? `${profile.name} — ${profile.location}`
                      : "Verified editorial portrait placeholder — upload in Admin Panel"
                  }
                  imageSrc={profile.portraitUrl || undefined}
                  alt={profile.name}
                  aspectClass="aspect-[4/5]"
                />
              </Reveal>
            </div>

            <div className="space-y-12 lg:col-span-6 lg:col-start-7">
              <Reveal delay={0.1}>
                <p className="font-display text-xl font-medium leading-[1.45] text-[var(--ink-primary)] sm:text-2xl">
                  {about.introLead}
                </p>
              </Reveal>

              <Reveal delay={0.14}>
                <div className="border-t border-[var(--line-primary)] pt-8">
                  <h2 className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                    Professional Biography
                  </h2>
                  <div className="mt-4 space-y-4 text-base leading-[1.75] text-[var(--ink-secondary)]">
                    {about.biography.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              </Reveal>

              <Reveal delay={0.18}>
                <div className="border-t border-[var(--line-primary)] pt-8">
                  <h2 className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                    Entrepreneurial Journey
                  </h2>
                  <div className="mt-4 space-y-4 text-base leading-[1.75] text-[var(--ink-secondary)]">
                    {about.journey.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              </Reveal>

              <Reveal delay={0.22}>
                <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-6">
                  <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[var(--ink-muted)]">
                    Curriculum Vitae
                  </p>
                  {profile.cvUrl ? (
                    <a
                      href={profile.cvUrl}
                      download
                      className="mt-4 inline-flex items-center gap-2 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--surface-btn-text)] transition-colors hover:bg-transparent hover:text-[var(--ink-primary)]"
                    >
                      <Download size={14} aria-hidden="true" />
                      Download CV (PDF)
                    </a>
                  ) : (
                    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-[var(--ink-secondary)]">
                        CV PDF is not uploaded yet. Feel free to request a copy by
                        email.
                      </p>
                      <Link
                        href="/contact"
                        className="inline-flex shrink-0 items-center gap-2 border border-[var(--line-strong)] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-btn)] hover:text-[var(--surface-btn-text)]"
                      >
                        Request CV
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              How I Work
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl">
              My approach to building products and businesses.
            </h2>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {about.philosophy.map((item, idx) => (
              <Reveal key={`${item.index}-${idx}`} delay={idx * 0.06}>
                <div className="h-full border-t border-[var(--line-strong)] pt-6">
                  <span className="text-xs font-semibold tracking-[0.16em] text-[var(--ink-muted)]">
                    {item.index}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-semibold text-[var(--ink-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {item.detail}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Reveal>
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                  Verified Responsibilities
                </p>
                <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl">
                  Current &amp; Verified Roles.
                </h2>
              </Reveal>
            </div>

            <div className="lg:col-span-8">
              <div className="border-t border-[var(--line-primary)]">
                {about.verifiedResponsibilities.map((item, idx) => (
                  <Reveal key={`${item.role}-${idx}`} delay={idx * 0.05}>
                    <div className="border-b border-[var(--line-primary)] py-6">
                      <h3 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                        {item.role}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {item.scope}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--surface-subtle)]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
            <Reveal>
              <div className="h-full border border-[var(--line-primary)] bg-[var(--surface-page)] p-8 sm:p-10">
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                  Technology Interests
                </p>
                <ul className="mt-6 space-y-4">
                  {about.technologyInterests.map((item, idx) => (
                    <li
                      key={idx}
                      className="border-t border-[var(--line-primary)] pt-4 text-sm leading-relaxed text-[var(--ink-body)]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="h-full border border-[var(--line-primary)] bg-[var(--surface-page)] p-8 sm:p-10">
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                  Professional Interests
                </p>
                <ul className="mt-6 space-y-4">
                  {about.professionalInterests.map((item, idx) => (
                    <li
                      key={idx}
                      className="border-t border-[var(--line-primary)] pt-4 text-sm leading-relaxed text-[var(--ink-body)]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <ContactBanner
        headingPrefix={home.contactBannerHeadingPrefix}
        headingAccent={home.contactBannerHeadingAccent}
        subheading={home.contactBannerSubheading}
        ctaLabel={home.contactBannerCtaLabel}
      />
    </>
  );
}
