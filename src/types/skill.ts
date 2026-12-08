export type SkillCategory =
  | "Business & Entrepreneurship"
  | "Web Development"
  | "Database & Backend"
  | "E-commerce & Digital Business"
  | "Tools & Platforms";

export interface ManagedSkill {
  id: string;
  name: string;
  category: SkillCategory;
  description: string;
  imageUrl: string;
  displayOrder: number;
  published: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export const SKILL_CATEGORIES: SkillCategory[] = [
  "Business & Entrepreneurship",
  "Web Development",
  "Database & Backend",
  "E-commerce & Digital Business",
  "Tools & Platforms",
];

export const DEFAULT_SKILL_IMAGE_BY_CATEGORY: Record<SkillCategory, string> = {
  "Business & Entrepreneurship": "/images/skills/business.svg",
  "Web Development": "/images/skills/web-dev.svg",
  "Database & Backend": "/images/skills/database-backend.svg",
  "E-commerce & Digital Business": "/images/skills/ecommerce.svg",
  "Tools & Platforms": "/images/skills/tools-platforms.svg",
};

