import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getFrontendContent } from "../lib/frontend-content-store";
import { getPublishedSkills } from "../lib/skills-store";
import { getPublishedVentures } from "../lib/ventures-store";
import { Reveal } from "../components/editorial/Reveal";
import { EditorialFrame } from "../components/editorial/EditorialFrame";
import { SkillsSection } from "../components/editorial/SkillsSection";
import { ContactBanner } from "../components/editorial/ContactBanner";

export const dynamic = "force-dynamic";

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default async function HomePage() {
  const [content, publishedVentures, publishedSkills] = await Promise.all([
    getFrontendContent(),
    getPublishedVentures(),
    getPublishedSkills(),
  ]);

  const { profile, home, expertise, insights } = content;
  const featuredVentures = publishedVentures.filter((v) => v.featured);
  const homepageVentures =
    featuredVentures.length > 0 ? featuredVentures : publishedVentures;

  return (
    <>
      {/* ── Section 2: Editorial Hero ── */}
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 pt-14 pb-20 sm:px-8 sm:pt-20 sm:pb-28 lg:px-12 lg:pt-24 lg:pb-32">
          <Reveal>
            <div className="flex flex-col justify-between gap-2 border-b border-[var(--line-primary)] pb-5 text-xs font-semibold tracking-[0.16em] uppercase text-[var(--ink-muted)] sm:flex-row sm:items-center">
              <span className="text-[var(--ink-primary)]">{profile.name}</span>
              <span>{profile.title}</span>
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 items-start gap-12 lg:mt-16 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-8">
              <Reveal delay={0.05}>
                <h1 className="font-display text-[38px] font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-[54px] lg:text-[68px] xl:text-[80px]">
                  {home.heroHeadlinePrefix}{" "}
                  <span className="font-serif-editorial italic font-normal">
                    {home.heroHeadlineAccent}
                  </span>
                </h1>
              </Reveal>

              <Reveal delay={0.12}>
                <p className="mt-8 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg lg:text-[19px] lg:leading-[1.65]">
                  {profile.supportingText}
                </p>
              </Reveal>

              <Reveal delay={0.18}>
                <div className="mt-10 flex flex-wrap items-center gap-4">
                  <Link
                    href="/work"
                    className="group inline-flex items-center gap-3 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-7 py-4 text-sm font-semibold tracking-[0.02em] text-[var(--surface-btn-text)] transition-colors hover:bg-transparent hover:text-[var(--ink-primary)]"
                  >
                    {home.primaryCtaLabel}
                    <ArrowRight
                      size={16}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>

                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 border border-[var(--line-primary)] bg-[var(--surface-page)] px-7 py-4 text-sm font-semibold tracking-[0.02em] text-[var(--ink-primary)] transition-colors hover:border-[var(--line-strong)]"
                  >
                    {home.secondaryCtaLabel}
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={0.22}>
                <p className="mt-12 text-xs font-medium tracking-[0.14em] uppercase text-[var(--ink-muted)]">
                  {profile.locationTagline}
                </p>
              </Reveal>
            </div>

            <div className="lg:col-span-4">
              <Reveal delay={0.15}>
                <EditorialFrame
                  code={`SS / ${profile.location.toUpperCase()}`}
                  label={profile.name}
                  caption={
                    profile.portraitUrl
                      ? `${profile.name} — ${profile.location}`
                      : "Portrait photograph placeholder — upload in Admin Panel"
                  }
                  imageSrc={profile.portraitUrl || undefined}
                  alt={profile.name}
                  aspectClass="aspect-[4/5]"
                />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 3: Introduction ── */}
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <Reveal>
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                  01 / Introduction
                </p>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl">
                  {home.introHeading}
                </h2>
              </Reveal>
            </div>

            <div className="lg:col-span-7 lg:col-start-6">
              <Reveal delay={0.08}>
                <p className="text-lg leading-[1.7] text-[var(--ink-body)] sm:text-xl">
                  {home.introLead}
                </p>
                <p className="mt-6 text-base leading-[1.75] text-[var(--ink-secondary)]">
                  {home.introBody}
                </p>
                <div className="mt-8">
                  <Link
                    href="/about"
                    className="editorial-link text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    Read more about me
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 4: Selected Work (Published Admin Ventures) ── */}
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--line-primary)] pb-10 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                02 / Selected Work
              </p>
              <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
                Products &amp; Case Studies.
              </h2>
            </div>
            <Link
              href="/work"
              className="editorial-link text-sm font-semibold text-[var(--ink-primary)]"
            >
              View all work
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {publishedVentures.length === 0 ? (
            <div className="mt-14 border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-10 text-center text-sm text-[var(--ink-muted)]">
              No published ventures yet. Add and publish ventures from the Admin Panel.
            </div>
          ) : (
            <div className="mt-14 grid grid-cols-1 gap-x-10 gap-y-16 lg:grid-cols-12">
              {publishedVentures.map((venture, idx) => {
                const isWide = idx % 4 === 0 || idx % 4 === 3;
                const colSpan = isWide ? "lg:col-span-7" : "lg:col-span-5";
                const aspect = isWide ? "aspect-[16/10]" : "aspect-[4/3]";
                const monogram = getMonogram(venture.name);

                return (
                  <Reveal key={venture.id} delay={idx * 0.06} className={colSpan}>
                    <article className="group flex h-full flex-col">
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
                          alt={`${venture.name} — ${venture.industry}`}
                          aspectClass={aspect}
                          dark={idx % 2 === 1}
                        />
                      </Link>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-primary)] pb-3 text-xs text-[var(--ink-muted)]">
                        <span className="font-medium uppercase tracking-[0.12em]">
                          {venture.industry}
                        </span>
                        <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-medium text-[var(--ink-body)]">
                          {venture.status}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center gap-3.5">
                        {venture.logoUrl ? (
                          <img
                            src={venture.logoUrl}
                            alt={`${venture.name} logo`}
                            className="h-10 w-auto max-w-[110px] shrink-0 border border-[var(--line-primary)] bg-[var(--surface-subtle)] object-contain p-1.5"
                          />
                        ) : (
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--surface-btn)] bg-[var(--surface-btn)] font-display text-xs font-bold tracking-wider text-[var(--surface-btn-text)]">
                            {monogram}
                          </span>
                        )}

                        <h3 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                          <Link
                            href={`/ventures/${venture.slug}`}
                            className="inline-flex items-center gap-2 transition-opacity hover:opacity-75"
                          >
                            {venture.name}
                            <ArrowUpRight
                              size={20}
                              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </h3>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                        {venture.shortDescription}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[var(--ink-muted)]">
                        <span>
                          <strong className="font-semibold text-[var(--ink-body)]">
                            Role:
                          </strong>{" "}
                          {venture.role}
                        </span>
                        <Link
                          href={`/ventures/${venture.slug}`}
                          className="editorial-link font-semibold text-[var(--ink-primary)]"
                        >
                          View Venture
                          <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── Section 5: Ventures ── */}
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--line-primary)] pb-10 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                03 / Ventures
              </p>
              <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
                Independent Businesses.
              </h2>
            </div>
            <Link
              href="/ventures"
              className="editorial-link text-sm font-semibold text-[var(--ink-primary)]"
            >
              View all ventures
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {homepageVentures.map((venture, idx) => (
              <Reveal key={venture.id} delay={idx * 0.06}>
                <div className="flex h-full flex-col justify-between border border-[var(--line-primary)] bg-[var(--surface-page)] p-8 transition-colors duration-200 hover:border-[var(--line-strong)]">
                  <div>
                    <div className="flex items-center justify-between">
                      {venture.logoUrl ? (
                        <img
                          src={venture.logoUrl}
                          alt={`${venture.name} logo`}
                          className="h-12 w-auto max-w-[120px] border border-[var(--line-primary)] bg-[var(--surface-subtle)] object-contain p-1.5"
                        />
                      ) : (
                        <span className="inline-flex h-12 w-12 items-center justify-center border border-[var(--surface-btn)] bg-[var(--surface-btn)] font-display text-sm font-bold tracking-wider text-[var(--surface-btn-text)]">
                          {getMonogram(venture.name)}
                        </span>
                      )}
                      <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--ink-body)]">
                        {venture.status}
                      </span>
                    </div>

                    <p className="mt-7 text-xs font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                      {venture.industry}
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
                      <Link href={`/ventures/${venture.slug}`} className="hover:opacity-75">
                        {venture.name}
                      </Link>
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {venture.shortDescription}
                    </p>
                  </div>

                  <div className="mt-8 flex items-center justify-between border-t border-[var(--line-primary)] pt-5 text-xs">
                    <span className="text-[var(--ink-muted)]">{venture.role}</span>
                    <Link
                      href={`/ventures/${venture.slug}`}
                      className="editorial-link font-semibold text-[var(--ink-primary)]"
                    >
                      Details
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Section 6: Expertise ── */}
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Reveal>
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                  04 / Expertise
                </p>
                <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
                  What I Do.
                </h2>
                <p className="mt-5 text-base leading-relaxed text-[var(--ink-secondary)]">
                  {expertise.subheading}
                </p>
                <div className="mt-8">
                  <Link
                    href="/expertise"
                    className="editorial-link text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    See all skills &amp; tools
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-8">
              <div className="border-t border-[var(--line-primary)]">
                {expertise.categories.map((item, idx) => (
                  <Reveal key={item.index} delay={idx * 0.03}>
                    <div className="grid grid-cols-1 gap-3 border-b border-[var(--line-primary)] py-6 sm:grid-cols-12 sm:items-baseline">
                      <span className="text-xs font-medium tracking-[0.14em] text-[var(--ink-muted)] sm:col-span-2">
                        {item.index}
                      </span>
                      <h3 className="font-display text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:col-span-4">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:col-span-6">
                        {item.summary}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Visual Skills & Technologies ── */}
      <SkillsSection
        skills={publishedSkills}
        overline="05 / Skills & Technologies"
        heading="Skills & Technologies."
        subheading="The business, web development, backend, e-commerce, and platform tools I work with."
        showExpertiseLink
        defaultTab="Featured"
      />

      {/* ── Section 7: Philosophy ── */}
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)]">
        <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              05 / Philosophy
            </p>
            <blockquote className="mt-8 max-w-4xl font-display text-3xl font-medium leading-[1.22] tracking-[-0.025em] text-[var(--ink-primary)] sm:text-4xl lg:text-[44px]">
              {home.philosophyPrefix}{" "}
              <span className="font-serif-editorial italic font-normal">
                {home.philosophyAccent}
              </span>{" "}
              {home.philosophySuffix}
            </blockquote>
          </Reveal>
        </div>
      </section>

      {/* ── Section 8: Insights ── */}
      <section className="bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--line-primary)] pb-10 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                06 / Insights
              </p>
              <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
                Writing &amp; Perspectives.
              </h2>
            </div>
            <Link
              href="/insights"
              className="editorial-link text-sm font-semibold text-[var(--ink-primary)]"
            >
              Visit Insights
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {insights.articles.length > 0 ? (
            <div className="mt-10 divide-y divide-[var(--line-primary)]">
              {insights.articles.slice(0, 3).map((article) => (
                <article
                  key={article.slug}
                  className="grid grid-cols-1 gap-4 py-8 lg:grid-cols-12 lg:items-baseline"
                >
                  <span className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] lg:col-span-3">
                    {article.publishedAt} · {article.topic}
                  </span>
                  <h3 className="font-display text-2xl font-semibold text-[var(--ink-primary)] lg:col-span-5">
                    {article.title}
                  </h3>
                  <p className="text-sm text-[var(--ink-secondary)] lg:col-span-4">
                    {article.summary}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-8 border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-8 lg:grid-cols-12 lg:p-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[var(--ink-muted)]">
                  Coming Soon
                </p>
                <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
                  Articles are on the way.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  New articles will appear here as I share lessons from my product
                  and business work.
                </p>
              </div>
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[var(--ink-muted)]">
                  Planned Topics
                </p>
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {insights.plannedTopics.map((topic) => (
                    <li
                      key={topic.index}
                      className="border-t border-[var(--line-primary)] pt-3 text-sm font-medium text-[var(--ink-body)]"
                    >
                      <span className="mr-2 text-xs text-[var(--ink-muted)]">
                        {topic.index}
                      </span>
                      {topic.title}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Section 9: Contact CTA ── */}
      <ContactBanner
        headingPrefix={home.contactBannerHeadingPrefix}
        headingAccent={home.contactBannerHeadingAccent}
        subheading={home.contactBannerSubheading}
        ctaLabel={home.contactBannerCtaLabel}
      />
    </>
  );
}
