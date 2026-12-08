import type { ExpertiseCategory, InsightArticle } from "../data/portfolio";

export interface FrontendContent {
  profile: {
    name: string;
    shortName: string;
    title: string;
    positioning: string;
    supportingText: string;
    location: string;
    locationTagline: string;
    email: string;
    linkedin: string;
    github: string;
    portraitUrl: string;
    cvUrl: string;
    copyright: string;
  };
  home: {
    heroHeadlinePrefix: string;
    heroHeadlineAccent: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    introHeading: string;
    introLead: string;
    introBody: string;
    philosophyPrefix: string;
    philosophyAccent: string;
    philosophySuffix: string;
    contactBannerHeadingPrefix: string;
    contactBannerHeadingAccent: string;
    contactBannerSubheading: string;
    contactBannerCtaLabel: string;
  };
  about: {
    introHeadline: string;
    introLead: string;
    biography: string[];
    journey: string[];
    philosophy: { index: string; title: string; detail: string }[];
    verifiedResponsibilities: { role: string; scope: string }[];
    technologyInterests: string[];
    professionalInterests: string[];
  };
  expertise: {
    headingPrefix: string;
    headingAccent: string;
    subheading: string;
    coreTechnologies: string[];
    categories: ExpertiseCategory[];
  };
  insights: {
    headingPrefix: string;
    headingAccent: string;
    subheading: string;
    articles: InsightArticle[];
    plannedTopics: { index: string; title: string; description: string }[];
  };
  contact: {
    headingPrefix: string;
    headingAccent: string;
    subheading: string;
    locationNote: string;
  };
}

