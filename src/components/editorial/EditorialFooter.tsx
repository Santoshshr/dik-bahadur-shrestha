"use client";

import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { MAIN_NAV, PROFILE } from "../../data/portfolio";
import type { FrontendContent } from "../../types/frontend-content";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface EditorialFooterProps {
  profile?: FrontendContent["profile"];
}

export function EditorialFooter({ profile }: EditorialFooterProps) {
  const p = profile ?? PROFILE;
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="border-t border-[#222222] bg-[#050505] text-white">
      <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Identity */}
          <div className="lg:col-span-5">
            <Link href="/" aria-label={`${p.name} — Home`} className="inline-block">
              <img
                src={`${basePath}/logo.png`}
                alt={p.name}
                className="h-8 w-auto object-contain invert"
              />
            </Link>
            <p className="mt-5 font-display text-lg font-medium tracking-tight text-white">
              {p.name}
            </p>
            <p className="mt-1 text-sm text-[#A3A3A3]">{p.title}</p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#737373]">
              {p.positioning}
            </p>
            <p className="mt-6 text-xs font-medium tracking-[0.14em] uppercase text-[#737373]">
              {p.location}
            </p>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-3">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#737373]">
              Navigation
            </p>
            <ul className="mt-5 space-y-3">
              {MAIN_NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-[#D4D4D4] transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Channels */}
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#737373]">
              Connect
            </p>
            <ul className="mt-5 space-y-3">
              {p.email && (
                <li>
                  <a
                    href={`mailto:${p.email}`}
                    className="inline-flex items-center gap-1.5 text-sm text-[#D4D4D4] transition-colors hover:text-white"
                  >
                    {p.email}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </li>
              )}
              {p.linkedin && (
                <li>
                  <a
                    href={p.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-[#D4D4D4] transition-colors hover:text-white"
                  >
                    LinkedIn
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </li>
              )}
              {p.github && (
                <li>
                  <a
                    href={p.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-[#D4D4D4] transition-colors hover:text-white"
                  >
                    GitHub
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </li>
              )}
            </ul>

            <button
              type="button"
              onClick={scrollToTop}
              className="mt-10 inline-flex items-center gap-2 border border-[#262626] px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase text-[#D4D4D4] transition-colors hover:border-white hover:text-white"
            >
              Back to top
              <ArrowUp size={13} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-[#262626] pt-8 text-xs text-[#737373] sm:flex-row sm:items-center">
          <p>{p.copyright}</p>
          <p>{p.location} · Technology &amp; Ventures</p>
        </div>
      </div>
    </footer>
  );
}
