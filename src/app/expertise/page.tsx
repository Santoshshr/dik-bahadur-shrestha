import type { Metadata } from "next";
import { getFrontendContent } from "../../lib/frontend-content-store";
import { getPublishedSkills } from "../../lib/skills-store";
import { Reveal } from "../../components/editorial/Reveal";
import { SkillsSection } from "../../components/editorial/SkillsSection";
import { ContactBanner } from "../../components/editorial/ContactBanner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Expertise",
  description:
    "Skills and technologies used by Santosh Shrestha across product development, software engineering, e-commerce, and business software.",
  alternates: { canonical: "/expertise" },
};

export default async function ExpertisePage() {
  const [{ expertise, home }, publishedSkills] = await Promise.all([
    getFrontendContent(),
    getPublishedSkills(),
  ]);

  return (
    <>
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)]">
        <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                Core Technologies
              </p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Tools and languages I use regularly to build web apps and backend
                systems.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 lg:col-span-8">
              {expertise.coreTechnologies.map((tech) => (
                <span
                  key={tech}
                  className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-primary)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="border-t border-[var(--line-primary)]">
            {expertise.categories.map((category, idx) => (
              <Reveal key={`${category.index}-${idx}`} delay={idx * 0.04}>
                <div className="grid grid-cols-1 gap-8 border-b border-[var(--line-primary)] py-12 lg:grid-cols-12 lg:gap-10">
                  <div className="lg:col-span-4">
                    <span className="text-xs font-semibold tracking-[0.16em] text-[var(--ink-muted)]">
                      {category.index}
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                      {category.title}
                    </h2>
                  </div>

                  <div className="lg:col-span-5">
                    <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
                      {category.summary}
                    </p>
                    <ul className="mt-5 space-y-2.5">
                      {category.focusAreas.map((area, i) => (
                        <li
                          key={i}
                          className="flex gap-3 text-sm text-[var(--ink-body)]"
                        >
                          <span className="text-[var(--ink-muted)]">—</span>
                          <span>{area}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                      Focus &amp; Tools
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {category.technologies.map((tool) => (
                        <span
                          key={tool}
                          className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs text-[var(--ink-body)]"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <SkillsSection
        skills={publishedSkills}
        overline="Skills & Technologies"
        heading="Skills & Technologies."
        subheading="Organized by business, web development, backend, e-commerce, and daily tools."
        defaultTab="All"
        subtleBg
      />

      <ContactBanner
        headingPrefix={home.contactBannerHeadingPrefix}
        headingAccent={home.contactBannerHeadingAccent}
        subheading={home.contactBannerSubheading}
        ctaLabel={home.contactBannerCtaLabel}
      />
    </>
  );
}
