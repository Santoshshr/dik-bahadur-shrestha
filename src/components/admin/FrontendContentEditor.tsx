"use client";

import { useState, type ChangeEvent } from "react";
import { Plus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import type { FrontendContent } from "../../types/frontend-content";

export type FrontendSectionTab =
  | "home"
  | "about"
  | "expertise"
  | "insights"
  | "contact";

interface FrontendContentEditorProps {
  section: FrontendSectionTab;
  initialContent: FrontendContent;
  onSaved: (content: FrontendContent, message: string) => void;
  onError: (message: string) => void;
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const inputClass =
  "w-full border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none";

const labelClass =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]";

function parseLines(raw: string): string[] {
  return raw
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseCommaTags(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function FrontendContentEditor({
  section,
  initialContent,
  onSaved,
  onError,
}: FrontendContentEditorProps) {
  const [saved, setSaved] = useState<FrontendContent>(initialContent);
  const [content, setContent] = useState<FrontendContent>(initialContent);
  const [saving, setSaving] = useState(false);
  const [uploadingPortrait, setUploadingPortrait] = useState(false);

  const hasChanges = JSON.stringify(content) !== JSON.stringify(saved);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`${basePath}/api/content`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || "Failed to save frontend content.");
        return;
      }
      setSaved(data.content);
      setContent(data.content);
      onSaved(data.content, "Site content saved.");
    } catch {
      onError("Network error while saving frontend content.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePortraitUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingPortrait(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "profile");
      const res = await fetch(`${basePath}/api/admin/upload`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || "Portrait upload failed.");
        return;
      }
      setContent((prev) => ({
        ...prev,
        profile: { ...prev.profile, portraitUrl: data.url },
      }));
    } catch {
      onError("Network error while uploading portrait.");
    } finally {
      setUploadingPortrait(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Sticky action bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
            {section === "home" && "Home & Profile Content"}
            {section === "about" && "About Page Content"}
            {section === "expertise" && "Expertise & Capabilities"}
            {section === "insights" && "Insights & Articles"}
            {section === "contact" && "Contact Page & Channels"}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            {hasChanges
              ? "Unsaved changes."
              : "All content is saved."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasChanges && (
            <button
              type="button"
              onClick={() => setContent(saved)}
              className="inline-flex items-center gap-1.5 border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw size={13} /> Discard
            </button>
          )}
          <button
            type="button"
            disabled={saving || !hasChanges}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--surface-btn-text)] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Save size={13} />
            {saving ? "Saving..." : "Save Content"}
          </button>
        </div>
      </div>

      {/* ── HOME & PROFILE ── */}
      {section === "home" && (
        <div className="space-y-6">
          <div className="space-y-4 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)]">
              Personal Brand &amp; Profile
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  className={inputClass}
                  value={content.profile.name}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      profile: { ...p.profile, name: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Professional Title</label>
                <input
                  className={inputClass}
                  value={content.profile.title}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      profile: { ...p.profile, title: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Location</label>
                <input
                  className={inputClass}
                  value={content.profile.location}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      profile: { ...p.profile, location: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Location Tagline</label>
                <input
                  className={inputClass}
                  value={content.profile.locationTagline}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      profile: { ...p.profile, locationTagline: e.target.value },
                    }))
                  }
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Positioning Statement</label>
              <textarea
                rows={2}
                className={inputClass}
                value={content.profile.positioning}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    profile: { ...p.profile, positioning: e.target.value },
                  }))
                }
              />
            </div>

            <div>
              <label className={labelClass}>Hero Supporting Text</label>
              <textarea
                rows={2}
                className={inputClass}
                value={content.profile.supportingText}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    profile: { ...p.profile, supportingText: e.target.value },
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-4">
                <p className={labelClass}>Portrait Photo (Hero &amp; About)</p>
                {content.profile.portraitUrl ? (
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <img
                      src={content.profile.portraitUrl}
                      alt="Portrait preview"
                      className="h-16 w-14 border border-[var(--line-primary)] object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setContent((p) => ({
                          ...p,
                          profile: { ...p.profile, portraitUrl: "" },
                        }))
                      }
                      className="text-xs text-red-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <p className="mb-3 text-xs text-[var(--ink-muted)]">
                    No portrait uploaded yet.
                  </p>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 border border-[var(--line-strong)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em]">
                  <Upload size={13} />
                  {uploadingPortrait ? "Uploading..." : "Upload Portrait"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploadingPortrait}
                    onChange={handlePortraitUpload}
                  />
                </label>
              </div>

              <div className="space-y-3">
                <div>
                  <label className={labelClass}>CV PDF URL (optional)</label>
                  <input
                    className={inputClass}
                    placeholder="/cv/santosh-shrestha-cv.pdf or https://..."
                    value={content.profile.cvUrl}
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        profile: { ...p.profile, cvUrl: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Footer Copyright</label>
                  <input
                    className={inputClass}
                    value={content.profile.copyright}
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        profile: { ...p.profile, copyright: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)]">
              Homepage Hero, Intro, Philosophy &amp; CTA Banner
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Hero Headline (Main)</label>
                <input
                  className={inputClass}
                  value={content.home.heroHeadlinePrefix}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, heroHeadlinePrefix: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Hero Headline (Italic Accent)</label>
                <input
                  className={inputClass}
                  value={content.home.heroHeadlineAccent}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, heroHeadlineAccent: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Primary CTA Label</label>
                <input
                  className={inputClass}
                  value={content.home.primaryCtaLabel}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, primaryCtaLabel: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Secondary CTA Label</label>
                <input
                  className={inputClass}
                  value={content.home.secondaryCtaLabel}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, secondaryCtaLabel: e.target.value },
                    }))
                  }
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Introduction Heading</label>
              <input
                className={inputClass}
                value={content.home.introHeading}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    home: { ...p.home, introHeading: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>Introduction Lead Paragraph</label>
              <textarea
                rows={2}
                className={inputClass}
                value={content.home.introLead}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    home: { ...p.home, introLead: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>Introduction Supporting Paragraph</label>
              <textarea
                rows={2}
                className={inputClass}
                value={content.home.introBody}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    home: { ...p.home, introBody: e.target.value },
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className={labelClass}>Philosophy Statement (Start)</label>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={content.home.philosophyPrefix}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, philosophyPrefix: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>Italic Accent Phrase</label>
                  <input
                    className={inputClass}
                    value={content.home.philosophyAccent}
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        home: { ...p.home, philosophyAccent: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Ending Phrase</label>
                  <input
                    className={inputClass}
                    value={content.home.philosophySuffix}
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        home: { ...p.home, philosophySuffix: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[var(--line-primary)] pt-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Bottom CTA Heading (Main)</label>
                <input
                  className={inputClass}
                  value={content.home.contactBannerHeadingPrefix}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, contactBannerHeadingPrefix: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Bottom CTA Heading (Italic)</label>
                <input
                  className={inputClass}
                  value={content.home.contactBannerHeadingAccent}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, contactBannerHeadingAccent: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Bottom CTA Subheading</label>
                <input
                  className={inputClass}
                  value={content.home.contactBannerSubheading}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, contactBannerSubheading: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Bottom CTA Button Label</label>
                <input
                  className={inputClass}
                  value={content.home.contactBannerCtaLabel}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      home: { ...p.home, contactBannerCtaLabel: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ABOUT PAGE ── */}
      {section === "about" && (
        <div className="space-y-6">
          <div className="space-y-4 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
            <div>
              <label className={labelClass}>About Intro Headline</label>
              <input
                className={inputClass}
                value={content.about.introHeadline}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    about: { ...p.about, introHeadline: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>Intro Lead</label>
              <textarea
                rows={2}
                className={inputClass}
                value={content.about.introLead}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    about: { ...p.about, introLead: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>Biography Paragraphs (one per line)</label>
              <textarea
                rows={4}
                className={inputClass}
                value={content.about.biography.join("\n")}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    about: { ...p.about, biography: parseLines(e.target.value) },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>
                Entrepreneurial Journey Paragraphs (one per line)
              </label>
              <textarea
                rows={4}
                className={inputClass}
                value={content.about.journey.join("\n")}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    about: { ...p.about, journey: parseLines(e.target.value) },
                  }))
                }
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Technology Interests (one per line)</label>
                <textarea
                  rows={5}
                  className={inputClass}
                  value={content.about.technologyInterests.join("\n")}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      about: {
                        ...p.about,
                        technologyInterests: parseLines(e.target.value),
                      },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Professional Interests (one per line)</label>
                <textarea
                  rows={5}
                  className={inputClass}
                  value={content.about.professionalInterests.join("\n")}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      about: {
                        ...p.about,
                        professionalInterests: parseLines(e.target.value),
                      },
                    }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em]">
                Verified Responsibilities
              </h2>
              <button
                type="button"
                onClick={() =>
                  setContent((p) => ({
                    ...p,
                    about: {
                      ...p.about,
                      verifiedResponsibilities: [
                        ...p.about.verifiedResponsibilities,
                        { role: "New Role", scope: "" },
                      ],
                    },
                  }))
                }
                className="inline-flex items-center gap-1 border border-[var(--line-primary)] px-2.5 py-1 text-xs"
              >
                <Plus size={12} /> Add Role
              </button>
            </div>
            {content.about.verifiedResponsibilities.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 border border-[var(--line-primary)] p-4 sm:grid-cols-12"
              >
                <input
                  className={`${inputClass} sm:col-span-4`}
                  value={item.role}
                  placeholder="Role title"
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      about: {
                        ...p.about,
                        verifiedResponsibilities: p.about.verifiedResponsibilities.map(
                          (r, i) => (i === idx ? { ...r, role: e.target.value } : r)
                        ),
                      },
                    }))
                  }
                />
                <input
                  className={`${inputClass} sm:col-span-7`}
                  value={item.scope}
                  placeholder="Scope & responsibilities"
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      about: {
                        ...p.about,
                        verifiedResponsibilities: p.about.verifiedResponsibilities.map(
                          (r, i) => (i === idx ? { ...r, scope: e.target.value } : r)
                        ),
                      },
                    }))
                  }
                />
                <button
                  type="button"
                  aria-label="Remove role"
                  onClick={() =>
                    setContent((p) => ({
                      ...p,
                      about: {
                        ...p.about,
                        verifiedResponsibilities: p.about.verifiedResponsibilities.filter(
                          (_, i) => i !== idx
                        ),
                      },
                    }))
                  }
                  className="flex items-center justify-center text-red-500 sm:col-span-1"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── EXPERTISE PAGE ── */}
      {section === "expertise" && (
        <div className="space-y-6">
          <div className="space-y-4 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Heading (Main)</label>
                <input
                  className={inputClass}
                  value={content.expertise.headingPrefix}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      expertise: { ...p.expertise, headingPrefix: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Heading (Italic Accent)</label>
                <input
                  className={inputClass}
                  value={content.expertise.headingAccent}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      expertise: { ...p.expertise, headingAccent: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Subheading</label>
              <textarea
                rows={2}
                className={inputClass}
                value={content.expertise.subheading}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    expertise: { ...p.expertise, subheading: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>
                Core Technology Stack (comma-separated)
              </label>
              <input
                className={inputClass}
                value={content.expertise.coreTechnologies.join(", ")}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    expertise: {
                      ...p.expertise,
                      coreTechnologies: parseCommaTags(e.target.value),
                    },
                  }))
                }
              />
            </div>
          </div>

          <div className="space-y-4 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em]">
                Capability Categories
              </h2>
              <button
                type="button"
                onClick={() =>
                  setContent((p) => ({
                    ...p,
                    expertise: {
                      ...p.expertise,
                      categories: [
                        ...p.expertise.categories,
                        {
                          index: String(p.expertise.categories.length + 1).padStart(
                            2,
                            "0"
                          ),
                          title: "New Capability",
                          summary: "",
                          focusAreas: [],
                          technologies: [],
                        },
                      ],
                    },
                  }))
                }
                className="inline-flex items-center gap-1 border border-[var(--line-primary)] px-2.5 py-1 text-xs"
              >
                <Plus size={12} /> Add Capability
              </button>
            </div>

            {content.expertise.categories.map((cat, idx) => (
              <div
                key={idx}
                className="space-y-3 border border-[var(--line-primary)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-muted)]">
                    {cat.index} — {cat.title}
                  </span>
                  <button
                    type="button"
                    aria-label="Delete capability"
                    onClick={() =>
                      setContent((p) => ({
                        ...p,
                        expertise: {
                          ...p.expertise,
                          categories: p.expertise.categories.filter(
                            (_, i) => i !== idx
                          ),
                        },
                      }))
                    }
                    className="text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    className={inputClass}
                    value={cat.title}
                    placeholder="Title"
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        expertise: {
                          ...p.expertise,
                          categories: p.expertise.categories.map((c, i) =>
                            i === idx ? { ...c, title: e.target.value } : c
                          ),
                        },
                      }))
                    }
                  />
                  <input
                    className={`${inputClass} sm:col-span-2`}
                    value={cat.summary}
                    placeholder="Summary"
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        expertise: {
                          ...p.expertise,
                          categories: p.expertise.categories.map((c, i) =>
                            i === idx ? { ...c, summary: e.target.value } : c
                          ),
                        },
                      }))
                    }
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={cat.focusAreas.join("\n")}
                    placeholder="Focus areas (one per line)"
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        expertise: {
                          ...p.expertise,
                          categories: p.expertise.categories.map((c, i) =>
                            i === idx
                              ? { ...c, focusAreas: parseLines(e.target.value) }
                              : c
                          ),
                        },
                      }))
                    }
                  />
                  <input
                    className={inputClass}
                    value={cat.technologies.join(", ")}
                    placeholder="Tools (comma-separated)"
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        expertise: {
                          ...p.expertise,
                          categories: p.expertise.categories.map((c, i) =>
                            i === idx
                              ? {
                                  ...c,
                                  technologies: parseCommaTags(e.target.value),
                                }
                              : c
                          ),
                        },
                      }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── INSIGHTS & ARTICLES ── */}
      {section === "insights" && (
        <div className="space-y-6">
          <div className="space-y-4 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em]">
                  Published Articles ({content.insights.articles.length})
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Add real articles here. Leave empty if none are published yet.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setContent((p) => ({
                    ...p,
                    insights: {
                      ...p.insights,
                      articles: [
                        {
                          slug: "",
                          title: "New Article",
                          topic: "Entrepreneurship",
                          summary: "",
                          publishedAt: new Date().toISOString().slice(0, 10),
                          readingTime: "5 min read",
                          content: [],
                        },
                        ...p.insights.articles,
                      ],
                    },
                  }))
                }
                className="inline-flex items-center gap-1 border border-[var(--line-strong)] px-3 py-1.5 text-xs font-semibold"
              >
                <Plus size={12} /> Add Article
              </button>
            </div>

            {content.insights.articles.map((article, idx) => (
              <div
                key={idx}
                className="space-y-3 border border-[var(--line-primary)] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{article.title}</span>
                  <button
                    type="button"
                    aria-label="Delete article"
                    onClick={() =>
                      setContent((p) => ({
                        ...p,
                        insights: {
                          ...p.insights,
                          articles: p.insights.articles.filter((_, i) => i !== idx),
                        },
                      }))
                    }
                    className="text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    className={inputClass}
                    value={article.title}
                    placeholder="Article Title"
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        insights: {
                          ...p.insights,
                          articles: p.insights.articles.map((a, i) =>
                            i === idx ? { ...a, title: e.target.value } : a
                          ),
                        },
                      }))
                    }
                  />
                  <input
                    className={inputClass}
                    value={article.topic}
                    placeholder="Topic"
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        insights: {
                          ...p.insights,
                          articles: p.insights.articles.map((a, i) =>
                            i === idx ? { ...a, topic: e.target.value } : a
                          ),
                        },
                      }))
                    }
                  />
                  <input
                    className={inputClass}
                    value={article.publishedAt}
                    placeholder="YYYY-MM-DD"
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        insights: {
                          ...p.insights,
                          articles: p.insights.articles.map((a, i) =>
                            i === idx ? { ...a, publishedAt: e.target.value } : a
                          ),
                        },
                      }))
                    }
                  />
                </div>
                <textarea
                  rows={2}
                  className={inputClass}
                  value={article.summary}
                  placeholder="Short summary"
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      insights: {
                        ...p.insights,
                        articles: p.insights.articles.map((a, i) =>
                          i === idx ? { ...a, summary: e.target.value } : a
                        ),
                      },
                    }))
                  }
                />
                <textarea
                  rows={4}
                  className={inputClass}
                  value={article.content.join("\n")}
                  placeholder="Article body paragraphs (one per line)"
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      insights: {
                        ...p.insights,
                        articles: p.insights.articles.map((a, i) =>
                          i === idx
                            ? { ...a, content: parseLines(e.target.value) }
                            : a
                        ),
                      },
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── CONTACT & CHANNELS ── */}
      {section === "contact" && (
        <div className="space-y-4 border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Contact Heading (Main)</label>
              <input
                className={inputClass}
                value={content.contact.headingPrefix}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    contact: { ...p.contact, headingPrefix: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>Contact Heading (Italic)</label>
              <input
                className={inputClass}
                value={content.contact.headingAccent}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    contact: { ...p.contact, headingAccent: e.target.value },
                  }))
                }
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Contact Page Intro</label>
            <textarea
              rows={2}
              className={inputClass}
              value={content.contact.subheading}
              onChange={(e) =>
                setContent((p) => ({
                  ...p,
                  contact: { ...p.contact, subheading: e.target.value },
                }))
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Direct Email</label>
              <input
                type="email"
                className={inputClass}
                value={content.profile.email}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    profile: { ...p.profile, email: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>LinkedIn URL</label>
              <input
                type="url"
                className={inputClass}
                value={content.profile.linkedin}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    profile: { ...p.profile, linkedin: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <label className={labelClass}>GitHub URL</label>
              <input
                type="url"
                className={inputClass}
                value={content.profile.github}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    profile: { ...p.profile, github: e.target.value },
                  }))
                }
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Location Availability Note</label>
            <input
              className={inputClass}
              value={content.contact.locationNote}
              onChange={(e) =>
                setContent((p) => ({
                  ...p,
                  contact: { ...p.contact, locationNote: e.target.value },
                }))
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
