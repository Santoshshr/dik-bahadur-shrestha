"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Globe,
  GlobeLock,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_SKILL_IMAGE_BY_CATEGORY,
  SKILL_CATEGORIES,
  type ManagedSkill,
  type SkillCategory,
} from "../../types/skill";
import { SkillsSection } from "../editorial/SkillsSection";

interface SkillsManagerProps {
  initialSkills: ManagedSkill[];
  onRefresh: () => Promise<void>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const inputClass =
  "w-full border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none";

const labelClass =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]";

export function SkillsManager({
  initialSkills,
  onRefresh,
  onSuccess,
  onError,
}: SkillsManagerProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | SkillCategory>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<
    "all" | "published" | "unpublished"
  >("all");
  const [showPreview, setShowPreview] = useState(false);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedSkill | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<SkillCategory>("Web Development");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState(
    DEFAULT_SKILL_IMAGE_BY_CATEGORY["Web Development"]
  );
  const [displayOrder, setDisplayOrder] = useState(1);
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<ManagedSkill | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setName("");
    setCategory("Web Development");
    setDescription("");
    setImageUrl(DEFAULT_SKILL_IMAGE_BY_CATEGORY["Web Development"]);
    setDisplayOrder(initialSkills.length + 1);
    setPublished(true);
    setFeatured(false);
    setModalOpen(true);
  }

  function openEdit(skill: ManagedSkill) {
    setEditing(skill);
    setName(skill.name);
    setCategory(skill.category);
    setDescription(skill.description);
    setImageUrl(skill.imageUrl);
    setDisplayOrder(skill.displayOrder);
    setPublished(skill.published);
    setFeatured(skill.featured);
    setModalOpen(true);
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "skills");
      const res = await fetch(`${basePath}/api/admin/upload`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || "Image upload failed.");
        return;
      }
      setImageUrl(data.url);
    } catch {
      onError("Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = editing
        ? `${basePath}/api/admin/skills/${editing.id}`
        : `${basePath}/api/admin/skills`;
      const res = await fetch(endpoint, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          description,
          imageUrl,
          displayOrder: Number(displayOrder) || 1,
          published,
          featured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || "Failed to save skill.");
        return;
      }
      setModalOpen(false);
      await onRefresh();
      onSuccess(editing ? `"${name}" updated.` : `"${name}" added.`);
    } catch {
      onError("Network error while saving skill.");
    } finally {
      setSubmitting(false);
    }
  }

  async function quickPatch(
    skill: ManagedSkill,
    patch: Partial<ManagedSkill>,
    message: string
  ) {
    setBusyId(skill.id);
    try {
      const res = await fetch(`${basePath}/api/admin/skills/${skill.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || "Update failed.");
        return;
      }
      await onRefresh();
      onSuccess(message);
    } catch {
      onError("Network error while updating skill.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    setBusyId(target.id);
    try {
      const res = await fetch(`${basePath}/api/admin/skills/${target.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        onError("Failed to delete skill.");
        return;
      }
      await onRefresh();
      onSuccess(`"${target.name}" was deleted.`);
    } catch {
      onError("Network error while deleting skill.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMoveOrder(indexInAll: number, direction: -1 | 1) {
    const targetIdx = indexInAll + direction;
    if (targetIdx < 0 || targetIdx >= initialSkills.length) return;
    const reordered = [...initialSkills];
    [reordered[indexInAll], reordered[targetIdx]] = [
      reordered[targetIdx],
      reordered[indexInAll],
    ];
    try {
      const res = await fetch(`${basePath}/api/admin/skills/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((s) => s.id) }),
      });
      if (!res.ok) {
        onError("Failed to reorder skills.");
        return;
      }
      await onRefresh();
      onSuccess("Skill display order updated.");
    } catch {
      onError("Network error while reordering.");
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialSkills.filter((s) => {
      if (categoryFilter !== "all" && s.category !== categoryFilter) return false;
      if (visibilityFilter === "published" && !s.published) return false;
      if (visibilityFilter === "unpublished" && s.published) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [initialSkills, search, categoryFilter, visibilityFilter]);

  const publishedSkills = useMemo(
    () => initialSkills.filter((s) => s.published),
    [initialSkills]
  );

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            Skills &amp; Technologies ({initialSkills.length})
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">
            Manage Skills
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-primary)] hover:border-[var(--line-strong)]"
          >
            {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
            {showPreview ? "Hide Preview" : "Preview Public Section"}
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--surface-btn-text)] hover:opacity-90"
          >
            <Plus size={14} /> Add Skill
          </button>
        </div>
      </div>

      {/* Live Public Preview */}
      {showPreview && (
        <div className="border border-[var(--line-strong)]">
          <div className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Live Public Preview ({publishedSkills.length} published skills)
          </div>
          <SkillsSection skills={publishedSkills} defaultTab="All" />
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as "all" | SkillCategory)
            }
            className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)]"
          >
            <option value="all">All Categories</option>
            {SKILL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={visibilityFilter}
            onChange={(e) =>
              setVisibilityFilter(
                e.target.value as "all" | "published" | "unpublished"
              )
            }
            className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)]"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="unpublished">Unpublished</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-[var(--line-primary)] bg-[var(--surface-page)]">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              <th className="px-4 py-3.5">Order</th>
              <th className="px-4 py-3.5">Skill</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Featured</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line-primary)]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]"
                >
                  No skills match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((skill) => {
                const indexInAll = initialSkills.findIndex((s) => s.id === skill.id);
                const isBusy = busyId === skill.id;
                const isLocalSvg = skill.imageUrl.endsWith(".svg");

                return (
                  <tr
                    key={skill.id}
                    className="transition-colors hover:bg-[var(--surface-subtle)]/60"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1">
                        <span className="w-6 font-mono text-xs text-[var(--ink-muted)]">
                          {skill.displayOrder}
                        </span>
                        <button
                          type="button"
                          disabled={indexInAll <= 0 || isBusy}
                          onClick={() => handleMoveOrder(indexInAll, -1)}
                          aria-label={`Move ${skill.name} up`}
                          className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={indexInAll >= initialSkills.length - 1 || isBusy}
                          onClick={() => handleMoveOrder(indexInAll, 1)}
                          aria-label={`Move ${skill.name} down`}
                          className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                        >
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={skill.imageUrl}
                          alt=""
                          className={`h-10 w-16 shrink-0 border border-[var(--line-primary)] bg-[var(--surface-subtle)] object-cover ${
                            isLocalSvg ? "dark:invert" : ""
                          }`}
                        />
                        <div className="max-w-xs">
                          <p className="font-display font-semibold text-[var(--ink-primary)]">
                            {skill.name}
                          </p>
                          <p className="truncate text-xs text-[var(--ink-muted)]">
                            {skill.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-[var(--ink-secondary)]">
                      {skill.category}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${
                          skill.published
                            ? "border-[var(--line-strong)] bg-[var(--surface-btn)] text-[var(--surface-btn-text)]"
                            : "border-[var(--line-primary)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                        }`}
                      >
                        {skill.published ? "Published" : "Draft"}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          quickPatch(
                            skill,
                            { featured: !skill.featured },
                            skill.featured
                              ? `"${skill.name}" removed from featured skills.`
                              : `"${skill.name}" marked as featured.`
                          )
                        }
                        className={`inline-flex items-center gap-1 border px-2.5 py-1 text-xs ${
                          skill.featured
                            ? "border-[var(--line-strong)] text-[var(--ink-primary)]"
                            : "border-[var(--line-primary)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        }`}
                      >
                        <Star
                          size={12}
                          fill={skill.featured ? "currentColor" : "none"}
                        />
                        {skill.featured ? "Featured" : "Standard"}
                      </button>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            quickPatch(
                              skill,
                              { published: !skill.published },
                              skill.published
                                ? `"${skill.name}" unpublished.`
                                : `"${skill.name}" published.`
                            )
                          }
                          className="inline-flex items-center gap-1 border border-[var(--line-primary)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--line-strong)]"
                        >
                          {skill.published ? (
                            <>
                              <GlobeLock size={12} /> Unpublish
                            </>
                          ) : (
                            <>
                              <Globe size={12} /> Publish
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEdit(skill)}
                          aria-label={`Edit ${skill.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
                        >
                          <Pencil size={13} />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDelete(skill)}
                          aria-label={`Delete ${skill.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-red-500 hover:border-red-500 hover:bg-red-500/10"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Skill Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="skill-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
        >
          <div className="w-full max-w-xl border border-[var(--line-primary)] bg-[var(--surface-page)] text-[var(--ink-primary)]">
            <div className="flex items-center justify-between border-b border-[var(--line-primary)] px-6 py-4">
              <h3 id="skill-modal-title" className="font-display text-lg font-semibold">
                {editing ? `Edit "${editing.name}"` : "Add New Skill"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)]"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="skill-name" className={labelClass}>
                    Skill Name *
                  </label>
                  <input
                    id="skill-name"
                    required
                    className={inputClass}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Python, Django, Product Strategy"
                  />
                </div>

                <div>
                  <label htmlFor="skill-category" className={labelClass}>
                    Category *
                  </label>
                  <select
                    id="skill-category"
                    className={inputClass}
                    value={category}
                    onChange={(e) => {
                      const nextCat = e.target.value as SkillCategory;
                      const prevDefault = DEFAULT_SKILL_IMAGE_BY_CATEGORY[category];
                      setCategory(nextCat);
                      if (imageUrl === prevDefault) {
                        setImageUrl(DEFAULT_SKILL_IMAGE_BY_CATEGORY[nextCat]);
                      }
                    }}
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="skill-desc" className={labelClass}>
                  Short Description *
                </label>
                <textarea
                  id="skill-desc"
                  rows={2}
                  required
                  className={inputClass}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="One clear sentence explaining how you use this skill."
                />
              </div>

              <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-4">
                <p className={labelClass}>Skill Image (16:10 recommended)</p>
                <div className="mb-3 flex items-center gap-4">
                  <img
                    src={imageUrl}
                    alt="Skill preview"
                    className={`h-16 w-26 border border-[var(--line-primary)] bg-[var(--surface-page)] object-cover ${
                      imageUrl.endsWith(".svg") ? "dark:invert" : ""
                    }`}
                  />
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--line-strong)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em]">
                      <Upload size={13} />
                      {uploading ? "Uploading..." : "Upload Image"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        disabled={uploading}
                        onChange={handleImageUpload}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setImageUrl(DEFAULT_SKILL_IMAGE_BY_CATEGORY[category])
                      }
                      className="border border-[var(--line-primary)] px-3 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      Use Default Visual
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="skill-order" className={labelClass}>
                    Display Order
                  </label>
                  <input
                    id="skill-order"
                    type="number"
                    min={1}
                    className={inputClass}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
                  />
                </div>

                <label className="flex items-end gap-2 pb-2.5 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                    className="h-4 w-4 accent-[var(--ink-primary)]"
                  />
                  Published
                </label>

                <label className="flex items-end gap-2 pb-2.5 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[var(--ink-primary)]"
                  />
                  Featured
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-[var(--line-primary)] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="border border-[var(--line-primary)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--surface-btn-text)] disabled:opacity-40"
                >
                  {submitting ? "Saving..." : editing ? "Save Skill" : "Add Skill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md border border-[var(--line-primary)] bg-[var(--surface-page)] p-6">
            <h3 className="font-display text-lg font-semibold">
              Delete &quot;{confirmDelete.name}&quot;?
            </h3>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              This will remove the skill from your admin list and hide it from the
              public site.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="border border-[var(--line-primary)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="bg-red-600 px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-red-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

