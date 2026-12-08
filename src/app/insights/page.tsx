import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getFrontendContent } from "../../lib/frontend-content-store";
import { Reveal } from "../../components/editorial/Reveal";
import { ContactBanner } from "../../components/editorial/ContactBanner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Insights",
  description:
    "Short, practical articles on building digital businesses, online marketplaces, and software products.",
  alternates: { canonical: "/insights" },
};

export default async function InsightsPage() {
  const { insights, home } = await getFrontendContent();

  return (
    <>
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 pt-16 pb-14 sm:px-8 lg:px-12 lg:pt-24 lg:pb-20">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              Insights &amp; Writing
            </p>
            <h1 className="mt-4 max-w-4xl font-display text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl">
              {insights.headingPrefix}{" "}
              <span className="font-serif-editorial italic font-normal">
                {insights.headingAccent}
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              {insights.subheading}
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          {insights.articles.length > 0 ? (
            <div className="divide-y divide-[var(--line-primary)] border-t border-b border-[var(--line-primary)]">
              {insights.articles.map((article) => (
                <article
                  key={article.slug}
                  className="grid grid-cols-1 gap-6 py-10 lg:grid-cols-12"
                >
                  <div className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] lg:col-span-3">
                    {article.publishedAt && <p>{article.publishedAt}</p>}
                    {article.topic && (
                      <p className="mt-1 text-[var(--ink-body)]">{article.topic}</p>
                    )}
                    {article.readingTime && (
                      <p className="mt-1">{article.readingTime}</p>
                    )}
                  </div>
                  <div className="lg:col-span-9">
                    <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                      {article.title}
                    </h2>
                    <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
                      {article.summary}
                    </p>
                    {article.content.length > 0 && (
                      <div className="mt-5 space-y-3 border-t border-[var(--line-primary)] pt-5 text-sm leading-[1.8] text-[var(--ink-secondary)]">
                        {article.content.map((p, idx) => (
                          <p key={idx}>{p}</p>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="space-y-16">
              <Reveal>
                <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-8 sm:p-12">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Status
                  </p>
                  <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                    No articles published yet.
                  </h2>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
                    I will publish practical articles here as I write up lessons
                    from real projects. If you would like to discuss any of these
                    topics, feel free to reach out.
                  </p>
                  <div className="mt-6">
                    <Link
                      href="/contact"
                      className="editorial-link text-sm font-semibold text-[var(--ink-primary)]"
                    >
                      Start a conversation
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Reveal>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                  Upcoming Topics
                </p>
                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {insights.plannedTopics.map((topic, idx) => (
                    <Reveal key={`${topic.index}-${idx}`} delay={idx * 0.04}>
                      <div className="h-full border border-[var(--line-primary)] bg-[var(--surface-page)] p-7">
                        <span className="text-xs font-semibold tracking-[0.16em] text-[var(--ink-muted)]">
                          {topic.index}
                        </span>
                        <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-[var(--ink-primary)]">
                          {topic.title}
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {topic.description}
                        </p>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          )}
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
