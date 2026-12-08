import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Eye } from "lucide-react";
import { isAdminAuthenticated } from "../../../lib/admin-auth";
import { getVentureBySlug } from "../../../lib/ventures-store";
import { EditorialFrame } from "../../../components/editorial/EditorialFrame";
import { ContactBanner } from "../../../components/editorial/ContactBanner";

export const dynamic = "force-dynamic";

interface VentureDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export async function generateMetadata({
  params,
  searchParams,
}: VentureDetailPageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const isPreview = query.preview === "1" && (await isAdminAuthenticated());
  const venture = await getVentureBySlug(slug, { includeUnpublished: isPreview });

  if (!venture) {
    return { title: "Venture Not Found" };
  }

  const title = venture.seoTitle || `${venture.name} — Venture`;
  const description = venture.seoDescription || venture.shortDescription;
  const ogImage = venture.ogImageUrl || venture.coverImageUrl;

  return {
    title,
    description,
    ...(venture.publishState !== "published"
      ? { robots: { index: false, follow: false } }
      : { alternates: { canonical: `/ventures/${venture.slug}` } }),
    openGraph: {
      title,
      description,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}

export default async function VentureDetailPage({
  params,
  searchParams,
}: VentureDetailPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const canPreview = query.preview === "1" && (await isAdminAuthenticated());
  const venture = await getVentureBySlug(slug, { includeUnpublished: canPreview });

  if (!venture) {
    notFound();
  }

  const isUnpublishedPreview = venture.publishState !== "published";
  const paragraphs = venture.fullDescription
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const socialEntries = [
    { label: "LinkedIn", url: venture.socialUrls.linkedin },
    { label: "GitHub", url: venture.socialUrls.github },
    { label: "X / Twitter", url: venture.socialUrls.x },
    { label: "Instagram", url: venture.socialUrls.instagram },
  ].filter((item): item is { label: string; url: string } => Boolean(item.url));

  return (
    <>
      {isUnpublishedPreview && (
        <div className="border-b border-amber-500/40 bg-amber-500/10 px-5 py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
          <span className="inline-flex items-center gap-2">
            <Eye size={14} aria-hidden="true" />
            Admin Preview Mode — This venture is currently {venture.publishState} and not publicly visible
          </span>
        </div>
      )}

      {/* Header */}
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 pt-12 pb-16 sm:px-8 lg:px-12 lg:pt-16 lg:pb-24">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/ventures"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back to Ventures
            </Link>

            {isUnpublishedPreview && (
              <Link
                href="/admin"
                className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-primary)] underline underline-offset-4"
              >
                Return to Admin
              </Link>
            )}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-4">
                {venture.logoUrl ? (
                  <img
                    src={venture.logoUrl}
                    alt={`${venture.name} logo`}
                    className="h-14 w-auto max-w-[160px] border border-[var(--line-primary)] bg-[var(--surface-subtle)] object-contain p-2"
                  />
                ) : (
                  <span className="inline-flex h-14 w-14 items-center justify-center border border-[var(--surface-btn)] bg-[var(--surface-btn)] font-display text-base font-bold tracking-wider text-[var(--surface-btn-text)]">
                    {getMonogram(venture.name)}
                  </span>
                )}

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
                  <span className="border border-[var(--line-strong)] px-2.5 py-1 text-[var(--ink-primary)]">
                    {venture.status}
                  </span>
                  {venture.featured && (
                    <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--ink-secondary)]">
                      Featured Venture
                    </span>
                  )}
                </div>
              </div>

              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                {venture.industry}
              </p>

              <h1 className="mt-2 font-display text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl">
                {venture.name}
              </h1>

              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--ink-secondary)]">
                {venture.shortDescription}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-6 border-t border-[var(--line-primary)] pt-6 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  My Role
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-[var(--ink-primary)]">
                  {venture.role}
                </dd>
              </div>
              {venture.startDate && (
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    Started
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[var(--ink-primary)]">
                    {venture.startDate}
                  </dd>
                </div>
              )}
              {venture.businessModel && (
                <div className="col-span-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    Business Model
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[var(--ink-primary)]">
                    {venture.businessModel}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </section>

      {/* Cover Visual */}
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)]">
        <div className="mx-auto max-w-[1360px] px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
          <EditorialFrame
            code={`VENTURE / ${getMonogram(venture.name)}`}
            label={venture.name}
            caption={venture.coverImageUrl ? `${venture.name} — Cover visual` : "Cover visual pending upload in Admin Panel"}
            imageSrc={venture.coverImageUrl || undefined}
            alt={`${venture.name} cover`}
            aspectClass="aspect-[16/9]"
          />
        </div>
      </section>

      {/* Body Details */}
      <article className="bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="space-y-16">
            {/* Overview / Full Description */}
            <section className="grid grid-cols-1 gap-6 border-b border-[var(--line-primary)] pb-14 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  01 / Overview
                </p>
              </div>
              <div className="space-y-5 lg:col-span-8">
                {paragraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-base leading-[1.8] text-[var(--ink-secondary)] sm:text-lg"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>

            {/* Gallery */}
            {venture.galleryImages.length > 0 && (
              <section className="grid grid-cols-1 gap-6 border-b border-[var(--line-primary)] pb-14 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Gallery
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-8">
                  {venture.galleryImages.map((imgUrl, idx) => (
                    <EditorialFrame
                      key={`${imgUrl}-${idx}`}
                      code={`GALLERY / ${String(idx + 1).padStart(2, "0")}`}
                      label={`${venture.name} — Image ${idx + 1}`}
                      imageSrc={imgUrl}
                      alt={`${venture.name} gallery image ${idx + 1}`}
                      aspectClass="aspect-[16/10]"
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Links & Channels */}
            {(venture.websiteUrl || socialEntries.length > 0) && (
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Links &amp; Channels
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-6 lg:col-span-8">
                  {venture.websiteUrl && (
                    <a
                      href={venture.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--surface-btn-text)] transition-colors hover:bg-transparent hover:text-[var(--ink-primary)]"
                    >
                      Visit Website
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  )}
                  {socialEntries.map((item) => (
                    <a
                      key={item.label}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="editorial-link text-sm font-semibold text-[var(--ink-primary)]"
                    >
                      {item.label}
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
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

