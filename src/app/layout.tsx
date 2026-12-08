import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Analytics } from "@vercel/analytics/next";
import "../index.css";
import { SiteChrome } from "../components/editorial/SiteChrome";
import { PROFILE, SITE_URL } from "../data/portfolio";
import { getFrontendContent } from "../lib/frontend-content-store";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${PROFILE.name} — ${PROFILE.title}`,
    template: `%s — ${PROFILE.name}`,
  },
  description: `${PROFILE.positioning} Based in ${PROFILE.location}.`,
  keywords: [
    "Santosh Shrestha",
    "Technology Entrepreneur",
    "Product Builder",
    "Kathmandu",
    "Nepal",
    "Chaahiyo",
    "Zorpido Cloud",
    "Zorpido Cafe",
    "SaaS",
    "E-commerce",
  ],
  authors: [{ name: PROFILE.name }],
  creator: PROFILE.name,
  icons: {
    icon: [{ url: `${basePath}/favicon.svg`, type: "image/svg+xml" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: PROFILE.name,
    title: `${PROFILE.name} — ${PROFILE.title}`,
    description: PROFILE.positioning,
  },
  twitter: {
    card: "summary_large_image",
    title: `${PROFILE.name} — ${PROFILE.title}`,
    description: PROFILE.positioning,
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  themeColor: "#090909",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [frontendContent, headerList] = await Promise.all([
    getFrontendContent(),
    headers(),
  ]);
  const nonce = headerList.get("x-nonce") ?? undefined;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script src={`${basePath}/theme-init.js`} nonce={nonce} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=Manrope:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <SiteChrome profile={frontendContent.profile}>{children}</SiteChrome>
        <Analytics />
      </body>
    </html>
  );
}
