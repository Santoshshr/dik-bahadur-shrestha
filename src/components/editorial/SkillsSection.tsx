"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  SKILL_CATEGORIES,
  type ManagedSkill,
  type SkillCategory,
} from "../../types/skill";

interface SkillsSectionProps {
  skills: ManagedSkill[];
  overline?: string;
  heading?: string;
  subheading?: string;
  showExpertiseLink?: boolean;
  defaultTab?: "Featured" | "All";
  subtleBg?: boolean;
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function SkillCard({ skill }: { skill: ManagedSkill }) {
  const isLocalSvg = skill.imageUrl.endsWith(".svg");
  const imgSrc = skill.imageUrl.startsWith("/")
    ? `${basePath}${skill.imageUrl}`
    : skill.imageUrl;

  return (
    <article className="group flex flex-col overflow-hidden border border-[var(--line-primary)] bg-[var(--surface-page)] transition-colors duration-200 hover:border-[var(--line-strong)]">
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--line-primary)] bg-[var(--surface-subtle)]">
        <img
          src={imgSrc}
          alt={`${skill.name} — ${skill.category}`}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
            isLocalSvg ? "dark:invert" : ""
          }`}
        />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
          <span>{skill.category}</span>
          {skill.featured && (
            <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-body)]">
              Core
            </span>
          )}
        </div>

        <h4 className="mt-3 font-display text-xl font-semibold tracking-tight text-[var(--ink-primary)]">
          {skill.name}
        </h4>

        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {skill.description}
        </p>
      </div>
    </article>
  );
}

export function SkillsSection({
  skills,
  overline = "Skills & Technologies",
  heading = "Skills & Technologies.",
  subheading = "Practical business, engineering, and product skills I use to build and run digital products.",
  showExpertiseLink = false,
  defaultTab = "All",
  subtleBg = false,
}: SkillsSectionProps) {
  const hasFeatured = skills.some((s) => s.featured);
  const [selectedTab, setSelectedTab] = useState<
    "Featured" | "All" | SkillCategory
  >(defaultTab === "Featured" && hasFeatured ? "Featured" : "All");

  const availableCategories = useMemo(
    () =>
      SKILL_CATEGORIES.filter((cat) =>
        skills.some((skill) => skill.category === cat)
      ),
    [skills]
  );

  const groupedSkills = useMemo(() => {
    const filtered =
      selectedTab === "Featured"
        ? skills.filter((s) => s.featured)
        : selectedTab === "All"
          ? skills
          : skills.filter((s) => s.category === selectedTab);

    return SKILL_CATEGORIES.map((category, idx) => ({
      index: String(idx + 1).padStart(2, "0"),
      category,
      items: filtered.filter((s) => s.category === category),
    })).filter((group) => group.items.length > 0);
  }, [skills, selectedTab]);

  if (skills.length === 0) return null;

  return (
    <section
      className={`border-b border-[var(--line-primary)] ${
        subtleBg ? "bg-[var(--surface-subtle)]" : "bg-[var(--surface-page)]"
      }`}
    >
      <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--line-primary)] pb-10 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              {overline}
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
              {heading}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
              {subheading}
            </p>
          </div>

          {showExpertiseLink && (
            <Link
              href="/expertise"
              className="editorial-link shrink-0 text-sm font-semibold text-[var(--ink-primary)]"
            >
              See full expertise
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter skills by category"
          className="mt-8 flex flex-wrap gap-2"
        >
          {hasFeatured && (
            <button
              type="button"
              role="tab"
              aria-selected={selectedTab === "Featured"}
              onClick={() => setSelectedTab("Featured")}
              className={`border px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
                selectedTab === "Featured"
                  ? "border-[var(--surface-btn)] bg-[var(--surface-btn)] text-[var(--surface-btn-text)]"
                  : "border-[var(--line-primary)] bg-[var(--surface-page)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Featured
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={selectedTab === "All"}
            onClick={() => setSelectedTab("All")}
            className={`border px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
              selectedTab === "All"
                ? "border-[var(--surface-btn)] bg-[var(--surface-btn)] text-[var(--surface-btn-text)]"
                : "border-[var(--line-primary)] bg-[var(--surface-page)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
            }`}
          >
            All ({skills.length})
          </button>

          {availableCategories.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={selectedTab === category}
              onClick={() => setSelectedTab(category)}
              className={`border px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
                selectedTab === category
                  ? "border-[var(--surface-btn)] bg-[var(--surface-btn)] text-[var(--surface-btn-text)]"
                  : "border-[var(--line-primary)] bg-[var(--surface-page)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Categorized Skill Groups */}
        <div className="mt-12 space-y-16">
          {groupedSkills.map((group) => (
            <div key={group.category}>
              <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-[var(--line-primary)] pb-3">
                <h3 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
                  <span className="mr-3 font-sans text-xs font-semibold tracking-[0.16em] text-[var(--ink-muted)]">
                    {group.index}
                  </span>
                  {group.category}
                </h3>
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "skill" : "skills"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((skill) => (
                  <SkillCard key={skill.id} skill={skill} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
