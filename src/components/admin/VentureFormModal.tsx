"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Trash2, Upload, X } from "lucide-react";
import {
  VENTURE_OPERATIONAL_STATUSES,
  VENTURE_PUBLISH_STATES,
  type ManagedVenture,
  type VentureOperationalStatus,
  type VenturePublishState,
} from "../../types/venture";

interface VentureFormModalProps {
  venture: ManagedVenture | null;
  nextDisplayOrder: number;
  onClose: () => void;
  onSaved: (venture: ManagedVenture, isNew: boolean) => void;
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function slugifyClient(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const inputClass =
  "w-full border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none";

const labelClass =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]";

export function VentureFormModal({
  venture,
  nextDisplayOrder,
  onClose,
  onSaved,
}: VentureFormModalProps) {
  const isEditing = Boolean(venture);

  const [name, setName] = useState(venture?.name ?? "");
  const [slug, setSlug] = useState(venture?.slug ?? "");
  const [slugEditedManually, setSlugEditedManually] = useState(isEditing);
  const [industry, setIndustry] = useState(venture?.industry ?? "");
  const [role, setRole] = useState(venture?.role ?? "");
  const [businessModel, setBusinessModel] = useState(venture?.businessModel ?? "");
  const [startDate, setStartDate] = useState(venture?.startDate ?? "");
  const [shortDescription, setShortDescription] = useState(
    venture?.shortDescription ?? ""
  );
  const [fullDescription, setFullDescription] = useState(
    venture?.fullDescription ?? ""
  );
  const [status, setStatus] = useState<VentureOperationalStatus>(
    venture?.status ?? "In Development"
  );
  const [publishState, setPublishState] = useState<VenturePublishState>(
    venture?.publishState ?? "draft"
  );
  const [featured, setFeatured] = useState(venture?.featured ?? false);
  const [displayOrder, setDisplayOrder] = useState(
    venture?.displayOrder ?? nextDisplayOrder
  );
  const [techInput, setTechInput] = useState(
    (venture?.technologyStack ?? []).join(", ")
  );

  // Images
  const [logoUrl, setLogoUrl] = useState(venture?.logoUrl ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(venture?.coverImageUrl ?? "");
  const [galleryImages, setGalleryImages] = useState<string[]>(
    venture?.galleryImages ?? []
  );
  const [ogImageUrl, setOgImageUrl] = useState(venture?.ogImageUrl ?? "");

  // Links
  const [websiteUrl, setWebsiteUrl] = useState(venture?.websiteUrl ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(venture?.socialUrls.linkedin ?? "");
  const [githubUrl, setGithubUrl] = useState(venture?.socialUrls.github ?? "");
  const [xUrl, setXUrl] = useState(venture?.socialUrls.x ?? "");
  const [instagramUrl, setInstagramUrl] = useState(
    venture?.socialUrls.instagram ?? ""
  );

  // SEO
  const [seoTitle, setSeoTitle] = useState(venture?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(
    venture?.seoDescription ?? ""
  );

  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadImageFile(file: File): Promise<string | null> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "ventures");
    const res = await fetch(`${basePath}/api/admin/upload`, {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Image upload failed.");
      return null;
    }
    return data.url as string;
  }

  async function removeUploadedFile(url: string) {
    if (!url.startsWith("/uploads/ventures/")) return;
    await fetch(`${basePath}/api/admin/upload`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    }).catch(() => {});
  }

  async function handleSingleImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    field: "logo" | "cover" | "og",
    currentUrl: string,
    setter: (url: string) => void
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setUploadingField(field);
    try {
      const url = await uploadImageFile(file);
      if (url) {
        if (currentUrl) await removeUploadedFile(currentUrl);
        setter(url);
      }
    } finally {
      setUploadingField(null);
    }
  }

  async function handleGalleryUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setError(null);
    setUploadingField("gallery");
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadImageFile(file);
        if (url) uploaded.push(url);
      }
      if (uploaded.length > 0) {
        setGalleryImages((prev) => [...prev, ...uploaded]);
      }
    } finally {
      setUploadingField(null);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = {
      name,
      slug,
      logoUrl,
      coverImageUrl,
      galleryImages,
      industry,
      shortDescription,
      fullDescription,
      role,
      businessModel,
      websiteUrl,
      socialUrls: {
        linkedin: linkedinUrl,
        github: githubUrl,
        x: xUrl,
        instagram: instagramUrl,
      },
      technologyStack: techInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      startDate,
      status,
      publishState,
      featured,
      displayOrder: Number(displayOrder) || 1,
      seoTitle,
      seoDescription,
      ogImageUrl,
    };

    try {
      const endpoint = isEditing
        ? `${basePath}/api/admin/ventures/${venture!.id}`
        : `${basePath}/api/admin/ventures`;
      const res = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save venture.");
        return;
      }
      onSaved(data.venture as ManagedVenture, !isEditing);
    } catch {
      setError("Network error while saving venture.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="venture-modal-title"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-6"
    >
      <div className="my-4 w-full max-w-4xl border border-[var(--line-primary)] bg-[var(--surface-page)] text-[var(--ink-primary)]">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--line-primary)] bg-[var(--surface-page)] px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              {isEditing ? "Edit Venture" : "Create Venture"}
            </p>
            <h2
              id="venture-modal-title"
              className="font-display text-xl font-semibold tracking-tight"
            >
              {isEditing ? venture?.name : "New Portfolio Venture"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 p-6">
          {error && (
            <div
              role="alert"
              className="border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* Section 1: Core Identity */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)]">
              01 / Basic Details &amp; Status
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="v-name" className={labelClass}>
                  Venture Name *
                </label>
                <input
                  id="v-name"
                  required
                  className={inputClass}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugEditedManually) {
                      setSlug(slugifyClient(e.target.value));
                    }
                  }}
                  placeholder="e.g. Chaahiyo"
                />
              </div>

              <div>
                <label htmlFor="v-slug" className={labelClass}>
                  URL Slug *
                </label>
                <input
                  id="v-slug"
                  required
                  className={inputClass}
                  value={slug}
                  onChange={(e) => {
                    setSlugEditedManually(true);
                    setSlug(slugifyClient(e.target.value));
                  }}
                  placeholder="chaahiyo"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="v-industry" className={labelClass}>
                  Industry / Category *
                </label>
                <input
                  id="v-industry"
                  required
                  className={inputClass}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="E-commerce / SaaS / FoodTech"
                />
              </div>

              <div>
                <label htmlFor="v-role" className={labelClass}>
                  My Role *
                </label>
                <input
                  id="v-role"
                  required
                  className={inputClass}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Founder & Product Architect"
                />
              </div>

              <div>
                <label htmlFor="v-start" className={labelClass}>
                  Start Date
                </label>
                <input
                  id="v-start"
                  className={inputClass}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  placeholder="2025 or Jan 2025"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="v-status" className={labelClass}>
                  Operational Status
                </label>
                <select
                  id="v-status"
                  className={inputClass}
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as VentureOperationalStatus)
                  }
                >
                  {VENTURE_OPERATIONAL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="v-publish" className={labelClass}>
                  Visibility
                </label>
                <select
                  id="v-publish"
                  className={inputClass}
                  value={publishState}
                  onChange={(e) =>
                    setPublishState(e.target.value as VenturePublishState)
                  }
                >
                  {VENTURE_PUBLISH_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="v-order" className={labelClass}>
                  Display Order
                </label>
                <input
                  id="v-order"
                  type="number"
                  min={1}
                  className={inputClass}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
                />
              </div>

              <div className="flex items-end pb-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[var(--ink-body)]">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[var(--ink-primary)]"
                  />
                  Featured Venture
                </label>
              </div>
            </div>
          </fieldset>

          {/* Section 2: Narrative & Business */}
          <fieldset className="space-y-4 border-t border-[var(--line-primary)] pt-6">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)]">
              02 / Description &amp; Business Model
            </legend>

            <div>
              <label htmlFor="v-short" className={labelClass}>
                Short Description *
              </label>
              <textarea
                id="v-short"
                rows={2}
                required
                className={inputClass}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Short 1–2 sentence summary for listing cards."
              />
            </div>

            <div>
              <label htmlFor="v-full" className={labelClass}>
                Full Description
              </label>
              <textarea
                id="v-full"
                rows={5}
                className={inputClass}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                placeholder="Full details shown on the venture page. Leave a blank line between paragraphs."
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="v-model" className={labelClass}>
                  Business Model
                </label>
                <input
                  id="v-model"
                  className={inputClass}
                  value={businessModel}
                  onChange={(e) => setBusinessModel(e.target.value)}
                  placeholder="e.g. B2B SaaS Subscription, Marketplace Commission"
                />
              </div>

              <div>
                <label htmlFor="v-tech" className={labelClass}>
                  Technology Stack (comma-separated)
                </label>
                <input
                  id="v-tech"
                  className={inputClass}
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  placeholder="Python, Django, PostgreSQL, React"
                />
              </div>
            </div>
          </fieldset>

          {/* Section 3: Media & Images */}
          <fieldset className="space-y-4 border-t border-[var(--line-primary)] pt-6">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)]">
              03 / Images (PNG, JPEG, WebP · Max 5 MB)
            </legend>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* Logo Upload */}
              <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-4">
                <p className={labelClass}>Venture Logo</p>
                {logoUrl ? (
                  <div className="mb-3 flex items-center justify-between border border-[var(--line-primary)] bg-[var(--surface-page)] p-3">
                    <img
                      src={logoUrl}
                      alt="Venture logo preview"
                      className="h-12 w-auto max-w-[160px] object-contain"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await removeUploadedFile(logoUrl);
                        setLogoUrl("");
                      }}
                      className="inline-flex items-center gap-1 text-xs text-red-500 hover:underline"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                ) : (
                  <p className="mb-3 text-xs text-[var(--ink-muted)]">
                    No logo uploaded (monogram badge shown as fallback).
                  </p>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 border border-[var(--line-strong)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-primary)] hover:bg-[var(--surface-btn)] hover:text-[var(--surface-btn-text)]">
                  <Upload size={13} />
                  {uploadingField === "logo"
                    ? "Uploading..."
                    : logoUrl
                      ? "Replace Logo"
                      : "Upload Logo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploadingField !== null}
                    onChange={(e) =>
                      handleSingleImageUpload(e, "logo", logoUrl, setLogoUrl)
                    }
                  />
                </label>
              </div>

              {/* Cover Upload */}
              <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-4">
                <p className={labelClass}>Cover Image</p>
                {coverImageUrl ? (
                  <div className="mb-3 space-y-2">
                    <img
                      src={coverImageUrl}
                      alt="Cover preview"
                      className="aspect-[16/9] w-full border border-[var(--line-primary)] object-cover"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await removeUploadedFile(coverImageUrl);
                        setCoverImageUrl("");
                      }}
                      className="inline-flex items-center gap-1 text-xs text-red-500 hover:underline"
                    >
                      <Trash2 size={13} /> Remove Cover
                    </button>
                  </div>
                ) : (
                  <p className="mb-3 text-xs text-[var(--ink-muted)]">
                    No cover image uploaded yet.
                  </p>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 border border-[var(--line-strong)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-primary)] hover:bg-[var(--surface-btn)] hover:text-[var(--surface-btn-text)]">
                  <Upload size={13} />
                  {uploadingField === "cover"
                    ? "Uploading..."
                    : coverImageUrl
                      ? "Replace Cover"
                      : "Upload Cover"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploadingField !== null}
                    onChange={(e) =>
                      handleSingleImageUpload(
                        e,
                        "cover",
                        coverImageUrl,
                        setCoverImageUrl
                      )
                    }
                  />
                </label>
              </div>
            </div>

            {/* Gallery Images */}
            <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className={labelClass}>Gallery Images ({galleryImages.length})</p>
                <label className="inline-flex cursor-pointer items-center gap-2 border border-[var(--line-strong)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-primary)] hover:bg-[var(--surface-btn)] hover:text-[var(--surface-btn-text)]">
                  <ImagePlus size={13} />
                  {uploadingField === "gallery" ? "Uploading..." : "Add Images"}
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploadingField !== null}
                    onChange={handleGalleryUpload}
                  />
                </label>
              </div>

              {galleryImages.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {galleryImages.map((imgUrl, idx) => (
                    <div
                      key={`${imgUrl}-${idx}`}
                      className="relative border border-[var(--line-primary)] bg-[var(--surface-page)]"
                    >
                      <img
                        src={imgUrl}
                        alt={`Gallery ${idx + 1}`}
                        className="aspect-[16/10] w-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Remove gallery image ${idx + 1}`}
                        onClick={async () => {
                          await removeUploadedFile(imgUrl);
                          setGalleryImages((prev) =>
                            prev.filter((_, i) => i !== idx)
                          );
                        }}
                        className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center bg-black/80 text-white hover:bg-red-600"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </fieldset>

          {/* Section 4: Links & Socials */}
          <fieldset className="space-y-4 border-t border-[var(--line-primary)] pt-6">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)]">
              04 / Links &amp; Social Media
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="v-website" className={labelClass}>
                  Website URL
                </label>
                <input
                  id="v-website"
                  type="url"
                  className={inputClass}
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                />
              </div>
              <div>
                <label htmlFor="v-linkedin" className={labelClass}>
                  LinkedIn URL
                </label>
                <input
                  id="v-linkedin"
                  type="url"
                  className={inputClass}
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/company/..."
                />
              </div>
              <div>
                <label htmlFor="v-github" className={labelClass}>
                  GitHub URL
                </label>
                <input
                  id="v-github"
                  type="url"
                  className={inputClass}
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/..."
                />
              </div>
              <div>
                <label htmlFor="v-x" className={labelClass}>
                  X / Twitter URL
                </label>
                <input
                  id="v-x"
                  type="url"
                  className={inputClass}
                  value={xUrl}
                  onChange={(e) => setXUrl(e.target.value)}
                  placeholder="https://x.com/..."
                />
              </div>
              <div>
                <label htmlFor="v-instagram" className={labelClass}>
                  Instagram URL
                </label>
                <input
                  id="v-instagram"
                  type="url"
                  className={inputClass}
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://instagram.com/..."
                />
              </div>
            </div>
          </fieldset>

          {/* Section 5: SEO */}
          <fieldset className="space-y-4 border-t border-[var(--line-primary)] pt-6">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)]">
              05 / SEO &amp; Open Graph
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="v-seo-title" className={labelClass}>
                  SEO Title
                </label>
                <input
                  id="v-seo-title"
                  className={inputClass}
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Custom page title for search engines"
                />
              </div>

              <div>
                <label htmlFor="v-og-url" className={labelClass}>
                  Open Graph Image
                </label>
                <div className="flex gap-2">
                  <input
                    id="v-og-url"
                    className={inputClass}
                    value={ogImageUrl}
                    onChange={(e) => setOgImageUrl(e.target.value)}
                    placeholder="Upload or paste URL"
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center justify-center border border-[var(--line-strong)] px-3 text-xs font-semibold uppercase text-[var(--ink-primary)] hover:bg-[var(--surface-btn)] hover:text-[var(--surface-btn-text)]">
                    <Upload size={14} />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={uploadingField !== null}
                      onChange={(e) =>
                        handleSingleImageUpload(e, "og", ogImageUrl, setOgImageUrl)
                      }
                    />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="v-seo-desc" className={labelClass}>
                SEO Description
              </label>
              <textarea
                id="v-seo-desc"
                rows={2}
                className={inputClass}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Meta description for search engines and link previews."
              />
            </div>
          </fieldset>

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--line-primary)] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="border border-[var(--line-primary)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingField !== null}
              className="border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--surface-btn-text)] transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Venture"
                  : "Create Venture"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

