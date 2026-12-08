export type VentureOperationalStatus =
  | "Idea"
  | "In Development"
  | "Active"
  | "Temporarily Closed"
  | "Discontinued"
  | "Archived";

export type VenturePublishState = "draft" | "published" | "archived";

export interface VentureSocialUrls {
  linkedin?: string;
  github?: string;
  x?: string;
  instagram?: string;
}

export interface ManagedVenture {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  coverImageUrl?: string;
  galleryImages: string[];
  industry: string;
  shortDescription: string;
  fullDescription: string;
  role: string;
  businessModel: string;
  websiteUrl?: string;
  socialUrls: VentureSocialUrls;
  technologyStack: string[];
  startDate?: string;
  status: VentureOperationalStatus;
  publishState: VenturePublishState;
  featured: boolean;
  displayOrder: number;
  seoTitle?: string;
  seoDescription?: string;
  ogImageUrl?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface VentureDashboardStats {
  totalVentures: number;
  publishedVentures: number;
  draftVentures: number;
  archivedVentures: number;
  totalProjects: number;
  recentUpdates: {
    id: string;
    name: string;
    slug: string;
    publishState: VenturePublishState;
    status: VentureOperationalStatus;
    updatedAt: string;
  }[];
}

export const VENTURE_OPERATIONAL_STATUSES: VentureOperationalStatus[] = [
  "Idea",
  "In Development",
  "Active",
  "Temporarily Closed",
  "Discontinued",
  "Archived",
];

export const VENTURE_PUBLISH_STATES: VenturePublishState[] = [
  "draft",
  "published",
  "archived",
];

