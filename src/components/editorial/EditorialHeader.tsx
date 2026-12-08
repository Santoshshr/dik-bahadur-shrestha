"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { MAIN_NAV, PROFILE } from "../../data/portfolio";
import { useTheme } from "../../hooks/useTheme";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function EditorialHeader() {
  const pathname = usePathname();
  const { isDark, toggle: toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-200 ${
        scrolled
          ? "border-b border-[var(--line-primary)] bg-[var(--surface-nav)] backdrop-blur-md"
          : "border-b border-transparent bg-[var(--surface-page)]"
      }`}
    >
      <div className="mx-auto flex h-18 max-w-[1360px] items-center justify-between px-5 sm:px-8 lg:px-12">
        {/* Brand */}
        <Link
          href="/"
          aria-label={`${PROFILE.name} — Home`}
          className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-[var(--ink-primary)]"
          onClick={() => setMobileOpen(false)}
        >
          <img
            src={`${basePath}/logo.png`}
            alt={PROFILE.name}
            className="h-7 w-auto object-contain transition-all dark:invert sm:h-8"
          />
        </Link>

        {/* Desktop Nav + Theme Toggle */}
        <div className="hidden items-center gap-7 lg:flex xl:gap-9">
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-7 xl:gap-8"
          >
            {MAIN_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-1 text-[13px] font-medium tracking-[0.02em] transition-colors ${
                    active
                      ? "text-[var(--ink-primary)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute right-0 -bottom-0.5 left-0 h-[1.5px] origin-left bg-[var(--ink-primary)] transition-transform duration-300 ${
                      active ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          <span
            aria-hidden="true"
            className="h-4 w-px bg-[var(--line-primary)]"
          />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]"
          >
            {isDark ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-11 w-11 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-primary)] transition-colors hover:border-[var(--line-strong)]"
          >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className="inline-flex h-11 w-11 items-center justify-center border border-[var(--line-primary)] text-[var(--ink-primary)] transition-colors hover:border-[var(--line-strong)]"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="fixed inset-x-0 top-18 bottom-0 z-40 overflow-y-auto border-t border-[var(--line-primary)] bg-[var(--surface-page)] lg:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-[1360px] flex-col px-5 py-8 sm:px-8"
          >
            {MAIN_NAV.map((item, idx) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-baseline justify-between border-b border-[var(--line-primary)] py-5 font-display text-2xl font-semibold tracking-tight transition-colors ${
                    active
                      ? "text-[var(--ink-primary)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-sans text-xs font-medium tracking-widest text-[var(--ink-muted)]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </Link>
              );
            })}

            <div className="mt-8 space-y-2 text-sm text-[var(--ink-muted)]">
              <p className="font-medium text-[var(--ink-body)]">{PROFILE.location}</p>
              <a
                href={`mailto:${PROFILE.email}`}
                className="block hover:text-[var(--ink-primary)]"
              >
                {PROFILE.email}
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
