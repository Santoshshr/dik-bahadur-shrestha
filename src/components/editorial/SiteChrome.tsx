"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { EditorialHeader } from "./EditorialHeader";
import { EditorialFooter } from "./EditorialFooter";
import type { FrontendContent } from "../../types/frontend-content";

export function SiteChrome({
  children,
  profile,
}: {
  children: ReactNode;
  profile?: FrontendContent["profile"];
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
  }

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div className="flex min-h-screen flex-col bg-[var(--surface-page)] text-[var(--ink-body)] transition-colors duration-200">
        <EditorialHeader />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <EditorialFooter profile={profile} />
      </div>
    </MotionConfig>
  );
}
