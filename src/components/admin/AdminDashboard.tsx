"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Globe,
  GlobeLock,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Search,
  Star,
  Sun,
  Trash2,
} from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import {
  VENTURE_OPERATIONAL_STATUSES,
  type ManagedVenture,
  type VentureDashboardStats,
  type VentureOperationalStatus,
  type VenturePublishState,
} from "../../types/venture";
import type { FrontendContent } from "../../types/frontend-content";
import type { ManagedProject } from "../../types/project";
import type { ManagedSkill } from "../../types/skill";
import { VentureFormModal } from "./VentureFormModal";
import {
  FrontendContentEditor,
  type FrontendSectionTab,
} from "./FrontendContentEditor";
import { SkillsManager } from "./SkillsManager";
import { ProjectsManager } from "./ProjectsManager";
import { SecurityLogViewer } from "./SecurityLogViewer";

type AdminMainTab = "ventures" | "projects" | "skills" | FrontendSectionTab | "security";

const ADMIN_TABS: { id: AdminMainTab; label: string }[] = [
  { id: "ventures", label: "Ventures" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "home", label: "Home & Profile" },
  { id: "about", label: "About" },
  { id: "expertise", label: "Expertise" },
  { id: "insights", label: "Insights" },
  { id: "contact", label: "Contact" },
  { id: "security", label: "Security Log" },
];

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  configured: boolean;
  dbConfigured: boolean;
  r2Configured: boolean;
  resendConfigured: boolean;
  mfaEnabled: boolean;
  initialVentures: ManagedVenture[];
  initialStats: VentureDashboardStats | null;
  initialFrontendContent: FrontendContent | null;
  initialSkills: ManagedSkill[];
  initialProjects: ManagedProject[];
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PAGE_SIZE = 6;

const inputClass =
  "w-full border border-[var(--line-primary)] bg-[var(--surface-page)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none";

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function AdminDashboard({
  initialAuthenticated,
  configured,
  dbConfigured,
  r2Configured,
  resendConfigured,
  mfaEnabled,
  initialVentures,
  initialStats,
  initialFrontendContent,
  initialSkills,
  initialProjects,
}: AdminDashboardProps) {
  const { isDark, toggle: toggleTheme } = useTheme();
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminMainTab>("ventures");
  const [ventures, setVentures] = useState<ManagedVenture[]>(initialVentures);
  const [stats, setStats] = useState<VentureDashboardStats | null>(initialStats);
  const [frontendContent, setFrontendContent] = useState<FrontendContent | null>(
    initialFrontendContent
  );
  const [skills, setSkills] = useState<ManagedSkill[]>(initialSkills);
  const [projects, setProjects] = useState<ManagedProject[]>(initialProjects);
  const [cleaningMedia, setCleaningMedia] = useState(false);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [publishFilter, setPublishFilter] = useState<"all" | VenturePublishState>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | VentureOperationalStatus>("all");
  const [page, setPage] = useState(1);

  // Modals & Feedback
  const [editingVenture, setEditingVenture] = useState<ManagedVenture | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: "delete" | "archive";
    venture: ManagedVenture;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function refreshDashboard() {
    const [venturesRes, contentRes, skillsRes, projectsRes] = await Promise.all([
      fetch(`${basePath}/api/admin/ventures`, { cache: "no-store" }),
      fetch(`${basePath}/api/content`, { cache: "no-store" }),
      fetch(`${basePath}/api/admin/skills`, { cache: "no-store" }),
      fetch(`${basePath}/api/admin/projects`, { cache: "no-store" }),
    ]);
    if (venturesRes.status === 401) {
      setAuthenticated(false);
      return;
    }
    if (venturesRes.ok) {
      const data = await venturesRes.json();
      setVentures(data.ventures ?? []);
      setStats(data.stats ?? null);
    }
    if (contentRes.ok) {
      const data = await contentRes.json();
      setFrontendContent(data.content ?? null);
    }
    if (skillsRes.ok) {
      const data = await skillsRes.json();
      setSkills(data.skills ?? []);
    }
    if (projectsRes.ok) {
      const data = await projectsRes.json();
      setProjects(data.projects ?? []);
    }
  }

  async function handleCleanupOrphans() {
    setCleaningMedia(true);
    setBanner(null);
    try {
      const res = await fetch(`${basePath}/api/admin/media/orphans`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Media cleanup failed." });
        return;
      }
      setBanner({
        type: "success",
        text: `Media cleanup complete: checked ${data.checked}, removed ${data.deleted} unused file(s).`,
      });
    } catch {
      setBanner({ type: "error", text: "Network error during media cleanup." });
    } finally {
      setCleaningMedia(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch(`${basePath}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          ...(mfaEnabled
            ? useRecoveryCode
              ? { recoveryCode }
              : { totpCode }
            : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || "Invalid credentials.");
        return;
      }
      setPassword("");
      setTotpCode("");
      setRecoveryCode("");
      setUseRecoveryCode(false);
      setAuthenticated(true);
      try {
        await refreshDashboard();
      } catch {
        setBanner({
          type: "error",
          text: "Signed in, but failed to load dashboard data. Please refresh.",
        });
      }
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch(`${basePath}/api/admin/logout`, { method: "POST" });
    setAuthenticated(false);
    setVentures([]);
    setStats(null);
    setFrontendContent(null);
    setSkills([]);
  }

  async function quickPatchVenture(
    venture: ManagedVenture,
    patch: Partial<ManagedVenture>,
    successText: string
  ) {
    setBusyId(venture.id);
    setBanner(null);
    try {
      const res = await fetch(`${basePath}/api/admin/ventures/${venture.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Update failed." });
        return;
      }
      await refreshDashboard();
      setBanner({ type: "success", text: successText });
    } catch {
      setBanner({ type: "error", text: "Network error while updating venture." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDestructive() {
    if (!confirmAction) return;
    const { type, venture } = confirmAction;
    setConfirmAction(null);

    if (type === "archive") {
      await quickPatchVenture(
        venture,
        { publishState: "archived", status: "Archived" },
        `"${venture.name}" was archived and hidden from the site.`
      );
      return;
    }

    setBusyId(venture.id);
    setBanner(null);
    try {
      const res = await fetch(`${basePath}/api/admin/ventures/${venture.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Delete failed." });
        return;
      }
      await refreshDashboard();
      setBanner({
        type: "success",
        text: `"${venture.name}" was deleted.`,
      });
    } catch {
      setBanner({ type: "error", text: "Network error while deleting venture." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleMoveOrder(indexInAll: number, direction: -1 | 1) {
    const targetIdx = indexInAll + direction;
    if (targetIdx < 0 || targetIdx >= ventures.length) return;
    const reordered = [...ventures];
    [reordered[indexInAll], reordered[targetIdx]] = [
      reordered[targetIdx],
      reordered[indexInAll],
    ];
    setVentures(reordered);

    try {
      const res = await fetch(`${basePath}/api/admin/ventures/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((v) => v.id) }),
      });
      if (!res.ok) {
        await refreshDashboard();
        setBanner({ type: "error", text: "Failed to save display order." });
        return;
      }
      await refreshDashboard();
      setBanner({ type: "success", text: "Display order updated." });
    } catch {
      await refreshDashboard();
      setBanner({ type: "error", text: "Network error while reordering." });
    }
  }

  const filteredVentures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ventures.filter((v) => {
      if (publishFilter !== "all" && v.publishState !== publishFilter) return false;
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.slug.toLowerCase().includes(q) ||
        v.industry.toLowerCase().includes(q) ||
        v.role.toLowerCase().includes(q)
      );
    });
  }, [ventures, search, publishFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredVentures.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedVentures = filteredVentures.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  // ── Unauthenticated Login Screen ──
  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--surface-page)] px-4 text-[var(--ink-primary)]">
        <div className="w-full max-w-sm border border-[var(--line-primary)] bg-[var(--surface-page)] p-8">
          <div className="mb-8 flex flex-col items-center text-center">
            <img
              src={`${basePath}/logo.png`}
              alt="Santosh Shrestha"
              className="mb-4 h-7 w-auto object-contain dark:invert"
            />
            <span className="inline-flex items-center gap-1.5 border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              <Lock size={11} aria-hidden="true" />
              Admin Login
            </span>
          </div>

          {!configured ? (
            <p className="border border-red-400/50 bg-red-500/10 p-3 text-center text-xs text-red-700 dark:text-red-300">
              <code>ADMIN_PASSWORD_HASH</code> (or <code>ADMIN_PASSWORD</code>) is
              not configured on the server.
            </p>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]"
                >
                  Admin Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className={inputClass}
                />
              </div>

              {mfaEnabled && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={useRecoveryCode ? "admin-recovery" : "admin-totp"}
                      className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]"
                    >
                      {useRecoveryCode
                        ? "One-Time Recovery Code"
                        : "Authenticator Code (6 digits)"}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setUseRecoveryCode((v) => !v);
                        setTotpCode("");
                        setRecoveryCode("");
                        setAuthError(null);
                      }}
                      className="text-[11px] font-medium text-[var(--ink-muted)] underline underline-offset-2 hover:text-[var(--ink-primary)]"
                    >
                      {useRecoveryCode ? "Use 6-digit code" : "Use recovery code"}
                    </button>
                  </div>
                  {useRecoveryCode ? (
                    <input
                      id="admin-recovery"
                      type="text"
                      autoComplete="off"
                      required
                      value={recoveryCode}
                      onChange={(e) =>
                        setRecoveryCode(e.target.value.toUpperCase().slice(0, 12))
                      }
                      placeholder="XXXX-XXXX"
                      className={`${inputClass} font-mono tracking-[0.2em]`}
                    />
                  ) : (
                    <input
                      id="admin-totp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) =>
                        setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="000000"
                      className={`${inputClass} tracking-[0.25em]`}
                    />
                  )}
                </div>
              )}

              {authError && (
                <p
                  role="alert"
                  className="border border-red-400/50 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
                >
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--surface-btn-text)] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {authLoading ? "Verifying..." : "Sign In"}
              </button>

              <div className="pt-1 text-center">
                <a
                  href={`${basePath}/admin/forgot-password`}
                  className="text-xs text-[var(--ink-muted)] underline underline-offset-4 hover:text-[var(--ink-primary)]"
                >
                  Forgot password?
                </a>
              </div>
            </form>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-[var(--line-primary)] pt-5 text-xs text-[var(--ink-muted)]">
            <a href={`${basePath}/`} className="hover:text-[var(--ink-primary)]">
              ← Return to portfolio
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-1.5 hover:text-[var(--ink-primary)]"
            >
              {isDark ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Authenticated Admin Dashboard ──
  return (
    <div className="min-h-screen bg-[var(--surface-page)] text-[var(--ink-primary)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--line-primary)] bg-[var(--surface-nav)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <img
              src={`${basePath}/logo.png`}
              alt="Santosh Shrestha"
              className="h-6 w-auto object-contain dark:invert"
            />
            <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              Venture Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center gap-1.5 border border-[var(--surface-btn)] bg-[var(--surface-btn)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--surface-btn-text)] transition-opacity hover:opacity-90"
            >
              <Plus size={14} />
              <span className="hidden sm:inline">New Venture</span>
            </button>

            <a
              href={`${basePath}/ventures`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-[var(--line-primary)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
            >
              <ExternalLink size={13} />
              <span className="hidden md:inline">View Site</span>
            </a>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 w-9 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-[var(--line-primary)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:border-red-500/60 hover:text-red-500"
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-10 px-5 py-10 sm:px-8 lg:px-12">
        {/* Infrastructure Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-[var(--ink-secondary)]">
            <span>
              Database:{" "}
              <strong className="text-[var(--ink-primary)]">
                {dbConfigured ? "Neon PostgreSQL" : "Local JSON Fallback"}
              </strong>
            </span>
            <span>
              Media:{" "}
              <strong className="text-[var(--ink-primary)]">
                {r2Configured ? "Cloudflare R2" : "Local Disk Fallback"}
              </strong>
            </span>
            <span>
              Email:{" "}
              <strong className="text-[var(--ink-primary)]">
                {resendConfigured ? "Resend Active" : "Not Configured"}
              </strong>
            </span>
            <span>
              MFA:{" "}
              <strong className="text-[var(--ink-primary)]">
                {mfaEnabled ? "TOTP Enabled" : "Optional (Not Set)"}
              </strong>
            </span>
          </div>
          {dbConfigured && r2Configured && (
            <button
              type="button"
              disabled={cleaningMedia}
              onClick={handleCleanupOrphans}
              className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-primary)] hover:border-[var(--line-strong)] disabled:opacity-40"
            >
              {cleaningMedia ? "Cleaning..." : "Clean Unused R2 Media"}
            </button>
          )}
        </div>

        {/* Section Tabs */}
        <nav
          aria-label="Admin sections"
          className="flex gap-1 overflow-x-auto border-b border-[var(--line-primary)] pb-px"
        >
          {ADMIN_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setBanner(null);
                }}
                className={`shrink-0 border-b-2 px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? "border-[var(--line-strong)] text-[var(--ink-primary)]"
                    : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Feedback Banner */}
        {banner && (
          <div
            role={banner.type === "error" ? "alert" : "status"}
            className={`flex items-center justify-between gap-3 border px-4 py-3 text-xs font-medium ${
              banner.type === "success"
                ? "border-[var(--line-strong)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                : "border-red-400/50 bg-red-500/10 text-red-700 dark:text-red-300"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {banner.type === "success" && <Check size={14} />}
              {banner.text}
            </span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === "projects" ? (
          <ProjectsManager
            initialProjects={projects}
            ventures={ventures}
            dbConfigured={dbConfigured}
            onRefresh={refreshDashboard}
            onSuccess={(message) => setBanner({ type: "success", text: message })}
            onError={(message) => setBanner({ type: "error", text: message })}
          />
        ) : activeTab === "skills" ? (
          <SkillsManager
            initialSkills={skills}
            onRefresh={refreshDashboard}
            onSuccess={(message) => setBanner({ type: "success", text: message })}
            onError={(message) => setBanner({ type: "error", text: message })}
          />
        ) : activeTab === "security" ? (
          <SecurityLogViewer onUnauthorized={() => setAuthenticated(false)} />
        ) : activeTab !== "ventures" && frontendContent ? (
          <FrontendContentEditor
            key={activeTab}
            section={activeTab}
            initialContent={frontendContent}
            onSaved={(updated, message) => {
              setFrontendContent(updated);
              setBanner({ type: "success", text: message });
            }}
            onError={(message) => setBanner({ type: "error", text: message })}
          />
        ) : (
          <>
        {/* Overview Stats */}
        <section aria-label="Dashboard overview">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Overview
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
                Venture Management
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: "Total Ventures", value: stats?.totalVentures ?? ventures.length },
              { label: "Published", value: stats?.publishedVentures ?? 0 },
              { label: "Drafts", value: stats?.draftVentures ?? 0 },
              { label: "Archived", value: stats?.archivedVentures ?? 0 },
              { label: "Total Projects", value: stats?.totalProjects ?? 0 },
            ].map((card) => (
              <div
                key={card.label}
                className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  {card.label}
                </p>
                <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
                  {card.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Venture Listing Controls & Table */}
        <section aria-label="Ventures table" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search */}
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, slug, or industry..."
                className={`${inputClass} pl-10`}
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by visibility"
                value={publishFilter}
                onChange={(e) => {
                  setPublishFilter(e.target.value as "all" | VenturePublishState);
                  setPage(1);
                }}
                className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--line-strong)] focus:outline-none"
              >
                <option value="all">All Visibility</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>

              <select
                aria-label="Filter by operational status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(
                    e.target.value as "all" | VentureOperationalStatus
                  );
                  setPage(1);
                }}
                className="border border-[var(--line-primary)] bg-[var(--surface-page)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--line-strong)] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                {VENTURE_OPERATIONAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto border border-[var(--line-primary)] bg-[var(--surface-page)]">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line-primary)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Venture</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Visibility</th>
                  <th className="px-4 py-3.5">Featured</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-primary)]">
                {paginatedVentures.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-sm text-[var(--ink-muted)]"
                    >
                      No ventures match your current filters.
                    </td>
                  </tr>
                ) : (
                  paginatedVentures.map((venture) => {
                    const indexInAll = ventures.findIndex((v) => v.id === venture.id);
                    const isBusy = busyId === venture.id;

                    return (
                      <tr
                        key={venture.id}
                        className="transition-colors hover:bg-[var(--surface-subtle)]/60"
                      >
                        {/* Order */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 font-mono text-xs text-[var(--ink-muted)]">
                              {venture.displayOrder}
                            </span>
                            <button
                              type="button"
                              disabled={indexInAll <= 0 || isBusy}
                              onClick={() => handleMoveOrder(indexInAll, -1)}
                              aria-label={`Move ${venture.name} up`}
                              className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={indexInAll >= ventures.length - 1 || isBusy}
                              onClick={() => handleMoveOrder(indexInAll, 1)}
                              aria-label={`Move ${venture.name} down`}
                              className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                        </td>

                        {/* Venture Identity */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            {venture.logoUrl ? (
                              <img
                                src={venture.logoUrl}
                                alt=""
                                className="h-9 w-9 border border-[var(--line-primary)] bg-[var(--surface-subtle)] object-contain p-1"
                              />
                            ) : (
                              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--surface-btn)] bg-[var(--surface-btn)] font-display text-xs font-bold text-[var(--surface-btn-text)]">
                                {getMonogram(venture.name)}
                              </span>
                            )}
                            <div>
                              <p className="font-display font-semibold text-[var(--ink-primary)]">
                                {venture.name}
                              </p>
                              <p className="text-xs text-[var(--ink-muted)]">
                                /ventures/{venture.slug} · {venture.industry}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Operational Status */}
                        <td className="px-4 py-4">
                          <span className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-body)]">
                            {venture.status}
                          </span>
                        </td>

                        {/* Visibility */}
                        <td className="px-4 py-4">
                          <span
                            className={`inline-block border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] ${
                              venture.publishState === "published"
                                ? "border-[var(--line-strong)] bg-[var(--surface-btn)] text-[var(--surface-btn-text)]"
                                : "border-[var(--line-primary)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                            }`}
                          >
                            {venture.publishState}
                          </span>
                        </td>

                        {/* Featured */}
                        <td className="px-4 py-4">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              quickPatchVenture(
                                venture,
                                { featured: !venture.featured },
                                venture.featured
                                  ? `"${venture.name}" removed from featured ventures.`
                                  : `"${venture.name}" marked as featured.`
                              )
                            }
                            aria-label={
                              venture.featured
                                ? `Unfeature ${venture.name}`
                                : `Feature ${venture.name}`
                            }
                            className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs transition-colors ${
                              venture.featured
                                ? "border-[var(--line-strong)] text-[var(--ink-primary)]"
                                : "border-[var(--line-primary)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                            }`}
                          >
                            <Star
                              size={12}
                              fill={venture.featured ? "currentColor" : "none"}
                            />
                            {venture.featured ? "Featured" : "Standard"}
                          </button>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                quickPatchVenture(
                                  venture,
                                  {
                                    publishState:
                                      venture.publishState === "published"
                                        ? "draft"
                                        : "published",
                                  },
                                  venture.publishState === "published"
                                    ? `"${venture.name}" unpublished (moved to draft).`
                                    : `"${venture.name}" published live.`
                                )
                              }
                              title={
                                venture.publishState === "published"
                                  ? "Unpublish"
                                  : "Publish"
                              }
                              className="inline-flex items-center gap-1 border border-[var(--line-primary)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--line-strong)]"
                            >
                              {venture.publishState === "published" ? (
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
                              href={`${basePath}/ventures/${venture.slug}?preview=1`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Preview venture"
                              aria-label={`Preview ${venture.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
                            >
                              <Eye size={13} />
                            </a>

                            <button
                              type="button"
                              onClick={() => setEditingVenture(venture)}
                              title="Edit venture"
                              aria-label={`Edit ${venture.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
                            >
                              <Pencil size={13} />
                            </button>

                            {venture.publishState !== "archived" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmAction({ type: "archive", venture })
                                }
                                title="Archive venture"
                                aria-label={`Archive ${venture.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
                              >
                                <Archive size={13} />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                setConfirmAction({ type: "delete", venture })
                              }
                              title="Delete venture"
                              aria-label={`Delete ${venture.name}`}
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

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>
              Showing {paginatedVentures.length} of {filteredVentures.length}{" "}
              ventures
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 border border-[var(--line-primary)] px-3 py-1.5 text-[var(--ink-primary)] hover:border-[var(--line-strong)] disabled:opacity-40"
              >
                <ChevronLeft size={13} /> Prev
              </button>
              <span>
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 border border-[var(--line-primary)] px-3 py-1.5 text-[var(--ink-primary)] hover:border-[var(--line-strong)] disabled:opacity-40"
              >
                Next <ChevronRight size={13} />
              </button>
            </div>
          </div>
        </section>

        {/* Recent Updates */}
        {stats && stats.recentUpdates.length > 0 && (
          <section
            aria-label="Recent updates"
            className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-6"
          >
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              Recent Updates
            </h2>
            <ul className="mt-4 divide-y divide-[var(--line-primary)]">
              {stats.recentUpdates.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div>
                    <span className="font-medium text-[var(--ink-primary)]">
                      {item.name}
                    </span>
                    <span className="ml-2 text-xs text-[var(--ink-muted)]">
                      ({item.publishState} · {item.status})
                    </span>
                  </div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    Updated {formatShortDate(item.updatedAt)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
          </>
        )}
      </main>

      {/* Create / Edit Modal */}
      {(isCreating || editingVenture) && (
        <VentureFormModal
          venture={editingVenture}
          nextDisplayOrder={ventures.length + 1}
          onClose={() => {
            setIsCreating(false);
            setEditingVenture(null);
          }}
          onSaved={async (saved, isNew) => {
            setIsCreating(false);
            setEditingVenture(null);
            await refreshDashboard();
            setBanner({
              type: "success",
              text: isNew
                ? `"${saved.name}" created (${saved.publishState}).`
                : `"${saved.name}" updated.`,
            });
          }}
        />
      )}

      {/* Destructive Action Confirmation Dialog */}
      {confirmAction && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md border border-[var(--line-primary)] bg-[var(--surface-page)] p-6 text-[var(--ink-primary)]">
            <h2 id="confirm-title" className="font-display text-lg font-semibold">
              {confirmAction.type === "delete"
                ? `Delete "${confirmAction.venture.name}"?`
                : `Archive "${confirmAction.venture.name}"?`}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {confirmAction.type === "delete"
                ? "This will remove the venture from your admin list and hide it from the public site."
                : "This hides the venture from the public site, but you can still edit or publish it later."}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="border border-[var(--line-primary)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-secondary)] hover:border-[var(--line-strong)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDestructive}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white ${
                  confirmAction.type === "delete"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-[#090909] hover:opacity-90 dark:bg-white dark:text-[#090909]"
                }`}
              >
                {confirmAction.type === "delete" ? "Confirm Delete" : "Confirm Archive"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
