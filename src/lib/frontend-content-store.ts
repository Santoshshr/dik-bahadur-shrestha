import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FrontendContent } from "../types/frontend-content";
import { DatabaseError, isDatabaseConfigured } from "./db";
import { isProductionEnvironment } from "./server-env";
import {
  dbGetFrontendContent,
  dbSaveFrontendContent,
} from "./db/repositories/site-content";
import { sanitizeSafeUrl, slugify } from "./ventures-store";

const CONTENT_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "frontend-content.json"
);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function str(v: unknown, maxLen = 4000): string {
  return typeof v === "string" ? v.trim().slice(0, maxLen) : "";
}

function strList(v: unknown, maxItems = 30, maxLen = 1000): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((i): i is string => typeof i === "string")
    .map((i) => i.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function sanitizeFrontendContent(input: unknown): FrontendContent | null {
  if (!isRecord(input)) return null;
  const { profile, home, about, expertise, insights, contact } = input;
  if (
    !isRecord(profile) ||
    !isRecord(home) ||
    !isRecord(about) ||
    !isRecord(expertise) ||
    !isRecord(insights) ||
    !isRecord(contact)
  ) {
    return null;
  }

  return {
    profile: {
      name: str(profile.name, 120),
      shortName: str(profile.shortName, 60),
      title: str(profile.title, 160),
      positioning: str(profile.positioning, 400),
      supportingText: str(profile.supportingText, 600),
      location: str(profile.location, 120),
      locationTagline: str(profile.locationTagline, 200),
      email: str(profile.email, 180),
      linkedin: sanitizeSafeUrl(profile.linkedin) ?? "",
      github: sanitizeSafeUrl(profile.github) ?? "",
      portraitUrl: sanitizeSafeUrl(profile.portraitUrl) ?? "",
      cvUrl: sanitizeSafeUrl(profile.cvUrl) ?? "",
      copyright: str(profile.copyright, 200),
    },
    home: {
      heroHeadlinePrefix: str(home.heroHeadlinePrefix, 300),
      heroHeadlineAccent: str(home.heroHeadlineAccent, 120),
      primaryCtaLabel: str(home.primaryCtaLabel, 80),
      secondaryCtaLabel: str(home.secondaryCtaLabel, 80),
      introHeading: str(home.introHeading, 200),
      introLead: str(home.introLead, 1000),
      introBody: str(home.introBody, 1500),
      philosophyPrefix: str(home.philosophyPrefix, 600),
      philosophyAccent: str(home.philosophyAccent, 120),
      philosophySuffix: str(home.philosophySuffix, 300),
      contactBannerHeadingPrefix: str(home.contactBannerHeadingPrefix, 120),
      contactBannerHeadingAccent: str(home.contactBannerHeadingAccent, 80),
      contactBannerSubheading: str(home.contactBannerSubheading, 300),
      contactBannerCtaLabel: str(home.contactBannerCtaLabel, 80),
    },
    about: {
      introHeadline: str(about.introHeadline, 250),
      introLead: str(about.introLead, 800),
      biography: strList(about.biography, 10, 2000),
      journey: strList(about.journey, 10, 2000),
      philosophy: Array.isArray(about.philosophy)
        ? about.philosophy.filter(isRecord).map((item, i) => ({
            index: str(item.index, 10) || String(i + 1).padStart(2, "0"),
            title: str(item.title, 160),
            detail: str(item.detail, 800),
          }))
        : [],
      verifiedResponsibilities: Array.isArray(about.verifiedResponsibilities)
        ? about.verifiedResponsibilities.filter(isRecord).map((item) => ({
            role: str(item.role, 200),
            scope: str(item.scope, 800),
          }))
        : [],
      technologyInterests: strList(about.technologyInterests, 20, 300),
      professionalInterests: strList(about.professionalInterests, 20, 300),
    },
    expertise: {
      headingPrefix: str(expertise.headingPrefix, 200),
      headingAccent: str(expertise.headingAccent, 120),
      subheading: str(expertise.subheading, 500),
      coreTechnologies: strList(expertise.coreTechnologies, 30, 80),
      categories: Array.isArray(expertise.categories)
        ? expertise.categories.filter(isRecord).map((cat, i) => ({
            index: str(cat.index, 10) || String(i + 1).padStart(2, "0"),
            title: str(cat.title, 120),
            summary: str(cat.summary, 600),
            focusAreas: strList(cat.focusAreas, 10, 300),
            technologies: strList(cat.technologies, 15, 80),
          }))
        : [],
    },
    insights: {
      headingPrefix: str(insights.headingPrefix, 200),
      headingAccent: str(insights.headingAccent, 120),
      subheading: str(insights.subheading, 500),
      articles: Array.isArray(insights.articles)
        ? insights.articles
            .filter(isRecord)
            .map((art) => {
              const title = str(art.title, 200);
              return {
                slug: slugify(str(art.slug, 140) || title),
                title,
                topic: str(art.topic, 120),
                summary: str(art.summary, 600),
                publishedAt: str(art.publishedAt, 40),
                readingTime: str(art.readingTime, 40),
                content: strList(art.content, 40, 4000),
              };
            })
            .filter((art) => art.title && art.slug)
        : [],
      plannedTopics: Array.isArray(insights.plannedTopics)
        ? insights.plannedTopics.filter(isRecord).map((topic, i) => ({
            index: str(topic.index, 10) || String(i + 1).padStart(2, "0"),
            title: str(topic.title, 160),
            description: str(topic.description, 500),
          }))
        : [],
    },
    contact: {
      headingPrefix: str(contact.headingPrefix, 140),
      headingAccent: str(contact.headingAccent, 80),
      subheading: str(contact.subheading, 500),
      locationNote: str(contact.locationNote, 240),
    },
  };
}

export async function getFrontendContent(): Promise<FrontendContent> {
  if (isDatabaseConfigured()) {
    try {
      const fromDb = await dbGetFrontendContent();
      if (fromDb) return fromDb;
    } catch (err) {
      if (isProductionEnvironment()) throw err;
    }
  }
  if (isProductionEnvironment()) {
    throw new DatabaseError(
      "Database is not configured or site content is not initialized in production.",
      "DB_NOT_CONFIGURED"
    );
  }
  const raw = await readFile(CONTENT_PATH, "utf-8");
  return JSON.parse(raw) as FrontendContent;
}

export async function saveFrontendContent(
  content: FrontendContent
): Promise<FrontendContent> {
  if (isDatabaseConfigured()) {
    return dbSaveFrontendContent(content);
  }
  if (isProductionEnvironment()) {
    throw new DatabaseError(
      "Database is not configured. Set DATABASE_URL in production.",
      "DB_NOT_CONFIGURED"
    );
  }
  const tmpPath = `${CONTENT_PATH}.tmp`;
  await writeFile(tmpPath, `${JSON.stringify(content, null, 2)}\n`, "utf-8");
  await rename(tmpPath, CONTENT_PATH);
  return content;
}

