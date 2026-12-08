"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Globe,
  GlobeLock,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { ManagedProject, ManagedProjectPublishState } from "../../types/project";
import type { ManagedVenture } from "../../types/venture";

interface ProjectsManagerProps {
  initialProjects: ManagedProject[];
  ventures: ManagedVenture[];
  dbConfigured: boolean;
  onRefresh: () => Promise<void>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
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

export function ProjectsManager({
  initialProjects,
  ventures,
  dbConfigured,
  onRefresh,
  onSuccess,
  onError,
}: ProjectsManagerProps) {
  const [search, setSearch] = useState("");
  const [publishFilter, setPublishFilter] = useState<"all" | ManagedProjectPublishState>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedProject | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [category, setCategory] = useState("");
  const [classification, setClassification] = useState<"Personal Venture" | "Client Project">(
    "Personal Venture"
  );
  const [ventureId, setVentureId] = useState<string>("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("In Development");
  const [publishState, setPublishState] = useState<ManagedProjectPublishState>("draft");
  const [featured, setFeatured] = useState(false);
  const [displayOrder, setDisplayOrder] = useState(1);
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [techInput, setTechInput] = useState("");
  const [projectUrl, setProjectUrl] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ManagedProject | null>(null);

  function openCreate() {
    setEditing(null);
    setName("");
    setSlug("");
    setSlugManual(false);
    setCategory("");
    setClassification("Personal Venture");
    setVentureId("");
    setRole("");
    setStatus("In Development");
    setPublishState("draft");
    setFeatured(false);
    setDisplayOrder(initialProjects.length + 1);
    setShortDescription("");
    setFullDescription("");
    setTechInput("");
    setProjectUrl("");
    setImages([]);
    setSeoTitle("");
    setSeoDescription("");
    setModalOpen(true);
  }

  function openEdit(project: ManagedProject) {
    setEditing(project);
    setName(project.name);
    setSlug(project.slug);
    setSlugManual(true);
    setCategory(project.category);
    setClassification(project.classification);
    setVentureId(project.ventureId ?? "");
    setRole(project.role);
    setStatus(project.status);
    setPublishState(project.publishState);
    setFeatured(project.featured);
    setDisplayOrder(project.displayOrder);
    setShortDescription(project.shortDescription);
    setFullDescription(project.fullDescription);
    setTechInput(project.technologies.join(", "));
    setProjectUrl(project.projectUrl ?? "");
    setImages(project.images);
    setSeoTitle(project.seoTitle ?? "");
    setSeoDescription(project.seoDescription ?? "");
    setModalOpen(true);
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "projects");
        const res = await fetch(`${basePath}/api/admin/upload`, {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          onError(data.error || "Image upload failed.");
          continue;
        }
        uploaded.push(data.url);
      }
      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded]);
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = editing
        ? `${basePath}/api/admin/projects/${editing.id}`
        : `${basePath}/api/admin/projects`;
      const res = await fetch(endpoint, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ventureId: ventureId || null,
          name,
          slug,
          category,
          classification,
          role,
          status,
          publishState,
          featured,
          displayOrder: Number(displayOrder) || 1,
          shortDescription,
          fullDescription,
          technologies: techInput
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          projectUrl,
          images,
          seoTitle,
          seoDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || "Failed to save project.");
        return;
      }
      setModalOpen(false);
      await onRefresh();
      onSuccess(editing ? `"${name}" updated.` : `"${name}" created.`);
    } catch {
      onError("Network error while saving project.");
    } finally {
      setSubmitting(false);
    }
  }

  async function quickPatch(
    project: ManagedProject,
    patch: Partial<ManagedProject>,
    message: string
  ) {
    setBusyId(project.id);
    try {
      const res = await fetch(`${basePath}/api/admin/projects/${project.id}`, {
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
      onError("Network error while updating project.");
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
      const res = await fetch(`${basePath}/api/admin/projects/${target.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || "Delete failed.");
        return;
      }
      await onRefresh();
      onSuccess(`"${target.name}" was deleted.`);
    } catch {
      onError("Network error while deleting project.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMoveOrder(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= initialProjects.length) return;
    const next = [...initialProjects];
    [next[idx], next[target]] = [next[target], next[idx]];
    const res = await fetch(`${basePath}/api/admin/projects/reorder`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: next.map((p) => p.id) }),
    });
    if (res.ok) {
      await onRefresh();
      onSuccess("Project order updated.");
    } else {
      onError("Failed to reorder projects.");
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProjects.filter((p) => {
      if (publishFilter !== "all" && p.publishState !== publishFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [initialProjects, search, publishFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            Projects / Case Studies ({initialProjects.length})
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">
            Manage Projects
          </h2>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--surface-btn-text)] hover:opacity-90"
        >
          <Plus size={14} /> Add Project
        </button>
      </div>

      {!dbConfigured && (
        <div className="border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
          Neon PostgreSQL (<code>DATABASE_URL</code>) is not connected yet. Showing
          read-only fallback projects until Phase 3 database migration runs.
        </div>
      )}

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
            placeholder="Search projects..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <select
          aria-label="Filter by visibility"
          value={publishFilter}
          onChange={(e) =>
            setPublishFilter(e.target.value as "all" | ManagedProjectPublishState)
          }
          className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)]"
        >
          <option value="all">All Visibility</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="overflow-x-auto border border-[var(--line-primary)] bg-[var(--surface-page)]">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              <th className="px-4 py-3.5">Order</th>
              <th className="px-4 py-3.5">Project</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Visibility</th>
              <th className="px-4 py-3.5">Featured</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line-primary)]">
            {filtered.map((project) => {
              const idx = initialProjects.findIndex((p) => p.id === project.id);
              const isBusy = busyId === project.id;

              return (
                <tr key={project.id} className="hover:bg-[var(--surface-subtle)]/60">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1">
                      <span className="w-5 font-mono text-xs text-[var(--ink-muted)]">
                        {project.displayOrder}
                      </span>
                      <button
                        type="button"
                        disabled={!dbConfigured || idx <= 0 || isBusy}
                        onClick={() => handleMoveOrder(idx, -1)}
                        aria-label={`Move ${project.name} up`}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={!dbConfigured || idx >= initialProjects.length - 1 || isBusy}
                        onClick={() => handleMoveOrder(idx, 1)}
                        aria-label={`Move ${project.name} down`}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <p className="font-display font-semibold text-[var(--ink-primary)]">
                      {project.name}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      /work/{project.slug} · {project.category}
                    </p>
                  </td>

                  <td className="px-4 py-3.5">
                    <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px]">
                      {project.status}
                    </span>
                  </td>

                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${
                        project.publishState === "published"
                          ? "border-[var(--line-strong)] bg-[var(--surface-btn)] text-[var(--surface-btn-text)]"
                          : "border-[var(--line-primary)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {project.publishState}
                    </span>
                  </td>

                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      disabled={!dbConfigured || isBusy}
                      onClick={() =>
                        quickPatch(
                          project,
                          { featured: !project.featured },
                          project.featured
                            ? `"${project.name}" unfeatured.`
                            : `"${project.name}" featured.`
                        )
                      }
                      className="inline-flex items-center gap-1 border border-[var(--line-primary)] px-2.5 py-1 text-xs disabled:opacity-40"
                    >
                      <Star
                        size={12}
                        fill={project.featured ? "currentColor" : "none"}
                      />
                      {project.featured ? "Featured" : "Standard"}
                    </button>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={!dbConfigured || isBusy}
                        onClick={() =>
                          quickPatch(
                            project,
                            {
                              publishState:
                                project.publishState === "published"
                                  ? "draft"
                                  : "published",
                            },
                            project.publishState === "published"
                              ? `"${project.name}" unpublished.`
                              : `"${project.name}" published.`
                          )
                        }
                        className="inline-flex items-center gap-1 border border-[var(--line-primary)] px-2.5 py-1.5 text-xs disabled:opacity-40"
                      >
                        {project.publishState === "published" ? (
                          <>
                            <GlobeLock size={12} /> Unpublish
                          </>
                        ) : (
                          <>
                            <Globe size={12} /> Publish
                          </>
                        )}
                      </button>

                      <a
                        href={`${basePath}/work/${project.slug}?preview=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Preview ${project.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)]"
                      >
                        <Eye size={13} />
                      </a>

                      <button
                        type="button"
                        onClick={() => openEdit(project)}
                        aria-label={`Edit ${project.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)]"
                      >
                        <Pencil size={13} />
                      </button>

                      <button
                        type="button"
                        disabled={!dbConfigured || isBusy}
                        onClick={() => setConfirmDelete(project)}
                        aria-label={`Delete ${project.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-red-500 hover:border-red-500 disabled:opacity-40"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-6"
        >
          <div className="my-4 w-full max-w-3xl border border-[var(--line-primary)] bg-[var(--surface-page)] text-[var(--ink-primary)]">
            <div className="flex items-center justify-between border-b border-[var(--line-primary)] px-6 py-4">
              <h3 className="font-display text-lg font-semibold">
                {editing ? `Edit "${editing.name}"` : "New Project"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)]"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Project Name *</label>
                  <input
                    required
                    className={inputClass}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slugManual) setSlug(slugifyClient(e.target.value));
                    }}
                  />
                </div>
                <div>
                  <label className={labelClass}>Slug *</label>
                  <input
                    required
                    className={inputClass}
                    value={slug}
                    onChange={(e) => {
                      setSlugManual(true);
                      setSlug(slugifyClient(e.target.value));
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Category *</label>
                  <input
                    required
                    className={inputClass}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Type</label>
                  <select
                    className={inputClass}
                    value={classification}
                    onChange={(e) =>
                      setClassification(
                        e.target.value as "Personal Venture" | "Client Project"
                      )
                    }
                  >
                    <option value="Personal Venture">Personal Venture</option>
                    <option value="Client Project">Client Project</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Linked Venture (optional)</label>
                  <select
                    className={inputClass}
                    value={ventureId}
                    onChange={(e) => setVentureId(e.target.value)}
                  >
                    <option value="">None</option>
                    {ventures.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>My Role *</label>
                  <input
                    required
                    className={inputClass}
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Status</label>
                  <input
                    className={inputClass}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Visibility</label>
                  <select
                    className={inputClass}
                    value={publishState}
                    onChange={(e) =>
                      setPublishState(e.target.value as ManagedProjectPublishState)
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Short Description *</label>
                <textarea
                  rows={2}
                  required
                  className={inputClass}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass}>Full Description</label>
                <textarea
                  rows={4}
                  className={inputClass}
                  value={fullDescription}
                  onChange={(e) => setFullDescription(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Technologies (comma-separated)</label>
                  <input
                    className={inputClass}
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Project URL</label>
                  <input
                    type="url"
                    className={inputClass}
                    value={projectUrl}
                    onChange={(e) => setProjectUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-4">
                <div className="flex items-center justify-between">
                  <p className={labelClass}>Project Images ({images.length})</p>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--line-strong)] px-3 py-1.5 text-xs font-semibold uppercase">
                    <ImagePlus size={13} />
                    {uploading ? "Uploading..." : "Upload Images"}
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={uploading}
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
                {images.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-3">
                    {images.map((url, idx) => (
                      <div key={idx} className="relative border border-[var(--line-primary)]">
                        <img
                          src={url}
                          alt={`Project ${idx + 1}`}
                          className="aspect-[16/10] w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-1 right-1 bg-black/80 p-1 text-white"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>SEO Title</label>
                  <input
                    className={inputClass}
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>SEO Description</label>
                  <input
                    className={inputClass}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-[var(--line-primary)] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="border border-[var(--line-primary)] px-4 py-2 text-xs font-semibold uppercase text-[var(--ink-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-5 py-2 text-xs font-semibold uppercase text-[var(--surface-btn-text)] disabled:opacity-40"
                >
                  {submitting ? "Saving..." : editing ? "Save Project" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
              This removes the project from your admin list and hides it from the
              public site.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="border border-[var(--line-primary)] px-4 py-2 text-xs font-semibold uppercase text-[var(--ink-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="bg-red-600 px-4 py-2 text-xs font-semibold uppercase text-white hover:bg-red-700"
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

