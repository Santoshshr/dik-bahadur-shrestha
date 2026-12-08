import type { MetadataRoute } from "next";
import { SITE_URL } from "../data/portfolio";
import { getPublishedProjects } from "../lib/projects-store";
import { getPublishedVentures } from "../lib/ventures-store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "",
    "/about",
    "/work",
    "/ventures",
    "/expertise",
    "/insights",
    "/contact",
  ];

  const now = new Date();
  const [publishedVentures, publishedProjects] = await Promise.all([
    getPublishedVentures(),
    getPublishedProjects(),
  ]);

  const pages: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.8,
  }));

  const caseStudies: MetadataRoute.Sitemap = publishedProjects.map((project) => ({
    url: `${SITE_URL}/work/${project.slug}`,
    lastModified: new Date(project.updatedAt),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const venturePages: MetadataRoute.Sitemap = publishedVentures.map((venture) => ({
    url: `${SITE_URL}/ventures/${venture.slug}`,
    lastModified: new Date(venture.updatedAt),
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  return [...pages, ...caseStudies, ...venturePages];
}
