import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface ContactBannerProps {
  headingPrefix?: string;
  headingAccent?: string;
  subheading?: string;
  ctaLabel?: string;
}

export function ContactBanner({
  headingPrefix = "Have an idea worth",
  headingAccent = "building?",
  subheading = "Get in touch to discuss your project, business, or partnership.",
  ctaLabel = "Get in Touch",
}: ContactBannerProps) {
  return (
    <section className="border-t border-[var(--line-primary)] bg-[#090909] text-white dark:bg-[#111111]">
      <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#737373]">
              Get in Touch
            </p>
            <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl">
              {headingPrefix}{" "}
              <span className="font-serif-editorial italic font-normal">
                {headingAccent}
              </span>
            </h2>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#A3A3A3] sm:text-lg">
              {subheading}
            </p>
          </div>

          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <Link
              href="/contact"
              className="group inline-flex items-center gap-3 border border-white bg-white px-7 py-4 text-sm font-semibold tracking-[0.02em] text-[#090909] transition-colors hover:bg-transparent hover:text-white"
            >
              {ctaLabel}
              <ArrowRight
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
