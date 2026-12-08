export type ManagedProjectPublishState = "draft" | "published" | "archived";

export interface ManagedProjectCaseStudy {
  overview?: string;
  objectives?: string[];
  problemAndChallenges?: string[];
  roleSummary?: string;
  contributions?: string[];
  solutionAndImplementation?: string;
  currentStatus?: string;
  lessonsAndFuture?: string[];
}

export interface ManagedProject {
  id: string;
  ventureId?: string | null;
  name: string;
  slug: string;
  category: string;
  classification: "Personal Venture" | "Client Project";
  shortDescription: string;
  fullDescription: string;
  role: string;
  technologies: string[];
  images: string[];
  caseStudy: ManagedProjectCaseStudy;
  projectUrl?: string;
  status: string;
  publishState: ManagedProjectPublishState;
  featured: boolean;
  displayOrder: number;
  seoTitle?: string;
  seoDescription?: string;
  ogImageUrl?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

