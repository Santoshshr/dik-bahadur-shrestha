import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getFrontendContent } from "../../lib/frontend-content-store";
import { Reveal } from "../../components/editorial/Reveal";
import { ContactForm } from "../../components/editorial/ContactForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Santosh Shrestha to discuss business ideas, products, or partnerships.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { profile, contact } = await getFrontendContent();

  return (
    <>
      <section className="border-b border-[var(--line-primary)] bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 pt-16 pb-14 sm:px-8 lg:px-12 lg:pt-24 lg:pb-20">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              Contact
            </p>
            <h1 className="mt-4 max-w-4xl font-display text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl">
              {contact.headingPrefix}{" "}
              <span className="font-serif-editorial italic font-normal">
                {contact.headingAccent}
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              {contact.subheading}
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-[var(--surface-page)]">
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
            <div className="space-y-10 lg:col-span-5">
              {profile.email && (
                <Reveal>
                  <div className="border-t border-[var(--line-primary)] pt-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                      Direct Email
                    </p>
                    <a
                      href={`mailto:${profile.email}`}
                      className="mt-2 inline-flex items-center gap-2 font-display text-xl font-semibold text-[var(--ink-primary)] hover:opacity-75"
                    >
                      {profile.email}
                      <ArrowUpRight size={18} aria-hidden="true" />
                    </a>
                  </div>
                </Reveal>
              )}

              <Reveal delay={0.05}>
                <div className="border-t border-[var(--line-primary)] pt-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Professional Profiles
                  </p>
                  <div className="mt-3 flex flex-col gap-3">
                    {profile.linkedin && (
                      <a
                        href={profile.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="editorial-link w-fit text-base font-medium text-[var(--ink-body)]"
                      >
                        LinkedIn
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                    )}
                    {profile.github && (
                      <a
                        href={profile.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="editorial-link w-fit text-base font-medium text-[var(--ink-body)]"
                      >
                        GitHub
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </Reveal>

              <Reveal delay={0.1}>
                <div className="border-t border-[var(--line-primary)] pt-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Location
                  </p>
                  <p className="mt-2 text-base font-medium text-[var(--ink-body)]">
                    {profile.location}
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    {contact.locationNote}
                  </p>
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-7">
              <Reveal delay={0.08}>
                <div className="border border-[var(--line-primary)] bg-[var(--surface-subtle)] p-6 sm:p-10">
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
                    Send a message
                  </h2>
                  <p className="mt-2 mb-8 text-sm text-[var(--ink-secondary)]">
                    Fields marked with * are required.
                  </p>
                  <ContactForm />
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
