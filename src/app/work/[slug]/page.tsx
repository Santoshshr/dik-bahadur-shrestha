import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Eye } from "lucide-react";
import { isAdminAuthenticated } from "../../../lib/admin-auth";
import { getManagedProjectBySlug } from "../../../lib/projects-store";
import { EditorialFrame } from "../../../components/editorial/EditorialFrame";
import { ContactBanner } from "../../../components/editorial/ContactBanner";

export const dynamic = "force-dynamic";

interface CaseStudyPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CaseStudyPageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const isPreview = query.preview === "1" && (await isAdminAuthenticated());
  const project = await getManagedProjectBySlug(slug, {
    includeUnpublished: isPreview,
  });

  if (!project) return { title: "Project Not Found" };

  return {
    title: project.seoTitle || `${project.name} — Case Study`,
    description: project.seoDescription || project.shortDescription,
    ...(project.publishState !== "published"
      ? { robots: { index: false, follow: false } }
      : { alternates: { canonical: `/work/${project.slug}` } }),
    openGraph: {
      title: project.seoTitle || project.name,
      description: project.seoDescription || project.shortDescription,
      ...(project.ogImageUrl ? { images: [{ url: project.ogImageUrl }] } : {}),
    },
  };
}

export default async function CaseStudyPage({
  params,
  searchParams,
}: CaseStudyPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const canPreview = query.preview === "1" && (await isAdminAuthenticated());
  const project = await getManagedProjectBySlug(slug, {
    includeUnpublished: canPreview,
  });

  if (!project) {
    notFound();
  }

  const isUnpublishedPreview = project.publishState !== "published";
  const cs = project.caseStudy;
  const paragraphs = (project.fullDescription || cs.overview || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      {isUnpublishedPreview && (
        <div className="border-b border-amber-500/40 bg-amber-500/10 px-5 py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
          <span className="inline-flex items-center gap-2">
            <Eye size={14} aria-hidden="true" />
            Admin Preview — This project is currently {project.publishState} and not publicly visible
          </span>
        </div>
      )}

      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 pt-12 pb-16 sm:px-8 lg:px-12 lg:pt-16 lg:pb-24">
          <Link
            href="/work"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Back to Work
          </Link>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
                <span className="border border-[var(--line-strong)] px-2.5 py-1 text-[var(--ink-primary)]">
                  {project.classification}
                </span>
                <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--ink-secondary)]">
                  {project.status}
                </span>
              </div>

              <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl">
                {project.name}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--ink-secondary)]">
                {project.shortDescription}
              </p>

              {project.projectUrl && (
                <div className="mt-6">
                  <a
                    href={project.projectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--surface-btn-text)] transition-colors hover:bg-transparent hover:text-[var(--ink-primary)]"
                  >
                    Visit Project
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-6 border-t border-[var(--line-primary)] pt-6 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  Category
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-[var(--ink-primary)]">
                  {project.category}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  My Role
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-[var(--ink-primary)]">
                  {project.role}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <article className="bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="space-y-16">
            {paragraphs.length > 0 && (
              <section className="grid grid-cols-1 gap-6 border-b border-[var(--line-primary)] pb-14 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Overview
                  </p>
                </div>
                <div className="space-y-4 lg:col-span-8">
                  {paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="text-base leading-[1.8] text-[var(--ink-secondary)] sm:text-lg"
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            )}

            {cs.objectives && cs.objectives.length > 0 && (
              <section className="grid grid-cols-1 gap-6 border-b border-[var(--line-primary)] pb-14 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Objectives
                  </p>
                </div>
                <ul className="space-y-3 lg:col-span-8">
                  {cs.objectives.map((item, i) => (
                    <li key={i} className="flex gap-3 text-base text-[var(--ink-secondary)]">
                      <span className="text-xs font-semibold text-[var(--ink-muted)] pt-1">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {project.images.length > 0 && (
              <section className="grid grid-cols-1 gap-6 border-b border-[var(--line-primary)] pb-14 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Visuals
                  </p>
                </div>
                <div className="space-y-8 lg:col-span-8">
                  {project.images.map((imgUrl, idx) => (
                    <EditorialFrame
                      key={`${imgUrl}-${idx}`}
                      code={`FIG ${String(idx + 1).padStart(2, "0")}`}
                      label={`${project.name} — Image ${idx + 1}`}
                      imageSrc={imgUrl}
                      alt={`${project.name} screenshot ${idx + 1}`}
                      aspectClass="aspect-[16/10]"
                    />
                  ))}
                </div>
              </section>
            )}

            {project.technologies.length > 0 && (
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Technologies
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 lg:col-span-8">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-body)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </article>

      <ContactBanner />
    </>
  );
}
