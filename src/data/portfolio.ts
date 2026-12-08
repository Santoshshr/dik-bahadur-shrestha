export type ProjectStatus =
  | "In Development"
  | "Concept"
  | "Completed"
  | "Live"
  | "Status Pending Verification";

export type ProjectClassification = "Personal Venture" | "Client Project";

export interface CaseStudyScreenshot {
  caption: string;
  aspect: "16/10" | "4/3";
  imageSrc?: string;
  placeholderNote: string;
}

export interface WorkProject {
  slug: string;
  index: string;
  name: string;
  category: string;
  classification: ProjectClassification;
  status: ProjectStatus;
  role: string;
  shortDescription: string;
  featured: boolean;
  visualCode: string;
  visualCaption: string;
  imageSrc?: string;
  liveUrl?: string;
  caseStudy: {
    overview: string;
    objectives: string[];
    problemAndChallenges: string[];
    roleSummary: string;
    contributions: string[];
    solutionAndImplementation: string;
    technologyStack: string[];
    screenshots: CaseStudyScreenshot[];
    currentStatus: string;
    lessonsAndFuture: string[];
  };
}

export interface PortfolioVenture {
  slug: string;
  monogram: string;
  name: string;
  industry: string;
  description: string;
  role: string;
  status: ProjectStatus;
  independenceNote?: string;
  highlights: string[];
  caseStudySlug?: string;
  websiteUrl?: string;
}

export interface ExpertiseCategory {
  index: string;
  title: string;
  summary: string;
  focusAreas: string[];
  technologies: string[];
}

export interface InsightArticle {
  slug: string;
  title: string;
  topic: string;
  summary: string;
  publishedAt: string;
  readingTime: string;
  content: string[];
}

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://santoshshr-portfolio.vercel.app";

export const PROFILE = {
  name: "Santosh Shrestha",
  shortName: "Santosh",
  title: "Technology Entrepreneur & Product Builder",
  positioning:
    "I build digital products and businesses that solve real problems.",
  supportingText:
    "I work across business, technology, and product development — taking ideas from early plans to working products.",
  location: "Kathmandu, Nepal",
  locationTagline: "Kathmandu, Nepal · Working globally.",
  email: "santosh.shrestha@inocyte.com",
  linkedin: "https://www.linkedin.com/in/santosh-shrestha-861120221/",
  github: "https://github.com/Santoshshr",
  cvUrl: "", // Add /cv/santosh-shrestha-cv.pdf once uploaded to public/
  copyright: `© ${new Date().getFullYear()} Santosh Shrestha. All rights reserved.`,
} as const;

export const MAIN_NAV = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Work", href: "/work" },
  { label: "Ventures", href: "/ventures" },
  { label: "Expertise", href: "/expertise" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
] as const;

export const WORK_PROJECTS: WorkProject[] = [
  {
    slug: "chaahiyo",
    index: "01",
    name: "Chaahiyo",
    category: "E-commerce / Multi-vendor Marketplace",
    classification: "Personal Venture",
    status: "In Development",
    role: "Founder & Product Architect",
    shortDescription:
      "An independent online store and marketplace that sells its own products and helps local businesses sell online.",
    featured: true,
    visualCode: "CH / 01",
    visualCaption: "Online store and seller marketplace platform",
    caseStudy: {
      overview:
        "Chaahiyo is an independent online retail business and multi-vendor marketplace. It sells its own products while giving local businesses a simple way to sell online.",
      objectives: [
        "Run a direct online store alongside local seller shops under one checkout.",
        "Give local businesses simple tools to manage products, stock, and orders.",
        "Build a reliable system designed for local delivery and payment workflows.",
      ],
      problemAndChallenges: [
        "Many local businesses do not have the technical setup needed to run their own online store.",
        "Marketplaces with multiple sellers require careful handling of split orders, product listings, and payouts.",
        "Managing direct inventory and third-party sellers together requires clear data separation and staff permissions.",
      ],
      roleSummary:
        "Founder responsible for business planning, product design, technical architecture, and software development.",
      contributions: [
        "Designed the combined retail and multi-vendor marketplace model.",
        "Planned seller onboarding, product catalogs, order tracking, and admin controls.",
        "Built the backend database structure and management tools for sellers and platform staff.",
      ],
      solutionAndImplementation:
        "Chaahiyo separates the customer storefront, seller workspace, and admin controls into clear modules. The system focuses on reliable order tracking and straightforward daily workflows for both direct retail and third-party sellers.",
      technologyStack: ["Python", "Django", "PostgreSQL", "React", "REST APIs", "Redis"],
      screenshots: [
        {
          caption: "Storefront & Category Browsing",
          aspect: "16/10",
          placeholderNote: "Product screenshot coming soon",
        },
        {
          caption: "Seller Management Dashboard",
          aspect: "16/10",
          placeholderNote: "Product screenshot coming soon",
        },
      ],
      currentStatus:
        "In Development — Active personal venture currently being built and prepared for launch.",
      lessonsAndFuture: [
        "Keep seller onboarding simple. Clear daily tools matter more than extra features early on.",
        "Next steps include automated payout reports, delivery tracking, and sales insights for sellers.",
      ],
    },
  },
  {
    slug: "zorpido-cloud",
    index: "02",
    name: "Zorpido Cloud",
    category: "SaaS / Business Management",
    classification: "Personal Venture",
    status: "In Development",
    role: "Founder & Systems Architect",
    shortDescription:
      "Cloud software that helps small and medium-sized businesses manage their daily operations in one place.",
    featured: true,
    visualCode: "ZC / 02",
    visualCaption: "Cloud business management software for growing teams",
    caseStudy: {
      overview:
        "Zorpido Cloud is cloud software built to help small and medium-sized businesses organize daily work, records, and team tasks in one reliable place.",
      objectives: [
        "Replace scattered spreadsheets and paper records with one cloud platform.",
        "Give each business customer its own secure account with clear staff permissions.",
        "Build a modular setup so businesses can enable only the tools they need.",
      ],
      problemAndChallenges: [
        "Many growing businesses rely on disconnected tools or manual tracking that break down as they grow.",
        "Large enterprise software is often too expensive and complicated for small and medium-sized teams.",
        "Keeping each customer's data strictly separate while keeping daily screens fast requires careful backend design.",
      ],
      roleSummary:
        "Founder leading product planning, system design, backend engineering, and user testing.",
      contributions: [
        "Defined the core business tools and modular software structure.",
        "Built the backend services, user login, role permissions, and database design.",
        "Set up clear patterns for accurate reporting and dependable daily workflows.",
      ],
      solutionAndImplementation:
        "Built on a structured relational database with strict account separation and clear modules. Every screen is designed for speed and ease of use so staff need minimal training.",
      technologyStack: ["Python", "Django", "PostgreSQL", "Redis", "Celery", "React", "TypeScript"],
      screenshots: [
        {
          caption: "Daily Operations Workspace",
          aspect: "16/10",
          placeholderNote: "Product screenshot coming soon",
        },
        {
          caption: "Business Settings & Staff Access",
          aspect: "16/10",
          placeholderNote: "Product screenshot coming soon",
        },
      ],
      currentStatus:
        "In Development — Active personal software venture currently under development.",
      lessonsAndFuture: [
        "Business software works best when daily tasks take fewer clicks and numbers are always accurate.",
        "Continue testing core tools with real businesses before adding extra modules.",
      ],
    },
  },
  {
    slug: "zorpido-cafe",
    index: "03",
    name: "Zorpido Cafe",
    category: "FoodTech / Restaurant Technology",
    classification: "Personal Venture",
    status: "In Development",
    role: "Founder & Product Builder",
    shortDescription:
      "A restaurant business paired with custom digital ordering and operations software.",
    featured: true,
    visualCode: "ZF / 03",
    visualCaption: "Restaurant operations and digital ordering tools",
    caseStudy: {
      overview:
        "Zorpido Cafe combines a modern restaurant concept with custom software that simplifies ordering, kitchen coordination, and daily management.",
      objectives: [
        "Match physical restaurant service with fast, dependable software.",
        "Reduce delays between front-of-house ordering and kitchen preparation.",
        "Create a repeatable, technology-supported restaurant model.",
      ],
      problemAndChallenges: [
        "Restaurants move fast during busy hours — slow or confusing software gets ignored immediately.",
        "When billing, menus, and daily tracking are disconnected, owners lose visibility into performance.",
      ],
      roleSummary:
        "Founder overseeing the restaurant concept, daily service workflows, and supporting software.",
      contributions: [
        "Mapped service and kitchen workflows from customer order to delivery.",
        "Designed the digital ordering and daily management software.",
        "Aligned customer experience with practical day-to-day kitchen operations.",
      ],
      solutionAndImplementation:
        "Focused on fast, straightforward tools built around real cafe workflows — keeping orders clear for staff and daily numbers easy to track.",
      technologyStack: ["Next.js", "React", "TypeScript", "PostgreSQL", "REST APIs"],
      screenshots: [
        {
          caption: "Digital Menu & Ordering Flow",
          aspect: "16/10",
          placeholderNote: "Product screenshot coming soon",
        },
      ],
      currentStatus:
        "In Development — Active restaurant and food technology venture in progress.",
      lessonsAndFuture: [
        "In food businesses, great software only works when paired with disciplined physical service.",
        "Plan to add stock forecasting and daily performance tracking as operations grow.",
      ],
    },
  },
  {
    slug: "hempmandu-australia",
    index: "04",
    name: "Hempmandu Australia",
    category: "E-commerce / International Project",
    classification: "Client Project",
    status: "Status Pending Verification",
    role: "E-commerce Developer & Technical Contributor",
    shortDescription:
      "An online store built for an Australian retail business, focused on clear product presentation and smooth checkout.",
    featured: true,
    visualCode: "HM / 04",
    visualCaption: "Online retail store for an Australian business",
    caseStudy: {
      overview:
        "Hempmandu Australia is an e-commerce project built for an Australian retail business to showcase its products and support online shopping.",
      objectives: [
        "Build a clean, trustworthy online store for international shoppers.",
        "Make product browsing and checkout simple on both mobile and desktop.",
        "Keep product and order management easy for the client team.",
      ],
      problemAndChallenges: [
        "International online stores need clear product details, shipping information, and fast page loads to build buyer trust.",
        "Balancing strong product visuals with quick mobile checkout.",
      ],
      roleSummary:
        "Technical contributor handling online store setup and frontend web development.",
      contributions: [
        "Built the storefront layout, responsive product pages, and core store templates.",
        "Made sure product browsing worked cleanly on phones and desktop screens.",
        "Helped set up catalog and order management tools for the client.",
      ],
      solutionAndImplementation:
        "Delivered a responsive online store focused on clean product imagery, simple navigation, and an easy checkout process.",
      technologyStack: ["E-commerce Setup", "Frontend Web Development", "Responsive UI"],
      screenshots: [
        {
          caption: "Storefront & Product Page",
          aspect: "16/10",
          placeholderNote: "Client screenshot pending approval",
        },
      ],
      currentStatus:
        "Client Project — Final launch status, live link, and technical details are awaiting confirmation.",
      lessonsAndFuture: [
        "Early mobile checkout testing and clear project scope help international projects run smoothly.",
        "Simple handoff guides help client teams update products on their own.",
      ],
    },
  },
];

export const VENTURES: PortfolioVenture[] = [
  {
    slug: "chaahiyo",
    monogram: "CH",
    name: "Chaahiyo",
    industry: "E-commerce & Multi-Vendor Marketplace",
    description:
      "An independent e-commerce business that retails its own products while operating a multi-vendor marketplace enabling local businesses to reach customers online.",
    role: "Founder & Product Architect",
    status: "In Development",
    independenceNote: "Independent business.",
    highlights: [
      "Dual first-party retail and third-party multi-vendor marketplace model",
      "Merchant catalog, inventory, and order workflow architecture",
      "Built for dependable local commerce and practical seller onboarding",
    ],
    caseStudySlug: "chaahiyo",
  },
  {
    slug: "zorpido-cloud",
    monogram: "ZC",
    name: "Zorpido Cloud",
    industry: "SaaS & SME Business Management",
    description:
      "A cloud business management platform focused on equipping small and medium-sized businesses with structured operational software.",
    role: "Founder & Systems Architect",
    status: "In Development",
    highlights: [
      "Multi-tenant SaaS architecture designed for growing SMEs",
      "Structured operational records, role-based permissions, and workflow reliability",
      "Modular foundation built to scale across business verticals",
    ],
    caseStudySlug: "zorpido-cloud",
  },
  {
    slug: "zorpido-cafe",
    monogram: "ZF",
    name: "Zorpido Cafe",
    industry: "FoodTech & Restaurant Technology",
    description:
      "A restaurant venture integrating physical hospitality operations with purpose-built digital ordering and management systems.",
    role: "Founder & Product Builder",
    status: "In Development",
    highlights: [
      "Hospitality concept backed by tailored operational technology",
      "Streamlined service workflows from customer ordering to daily operations",
      "Built for speed, consistency, and measurable unit execution",
    ],
    caseStudySlug: "zorpido-cafe",
  },
];

export const EXPERTISE_CATEGORIES: ExpertiseCategory[] = [
  {
    index: "01",
    title: "Product Development",
    summary:
      "Taking ideas from early hypothesis to structured, usable digital products through clear scoping, practical UX decisions, and iterative delivery.",
    focusAreas: [
      "Zero-to-one product definition and roadmapping",
      "Workflow mapping for real-world business operations",
      "Iterative release planning and user feedback integration",
    ],
    technologies: ["Product Strategy", "Prototyping", "Iterative Delivery"],
  },
  {
    index: "02",
    title: "Software Engineering",
    summary:
      "Writing maintainable, production-focused web applications with strong backend fundamentals, clean data modeling, and responsive frontend interfaces.",
    focusAreas: [
      "Full-stack web application development",
      "REST API design, authentication, and authorization",
      "Clean, readable, and security-conscious codebases",
    ],
    technologies: ["Python", "Django", "TypeScript", "React", "Next.js", "Tailwind CSS"],
  },
  {
    index: "03",
    title: "Technology Architecture",
    summary:
      "Designing pragmatic system architectures that balance reliability, security, and speed of execution without unnecessary complexity.",
    focusAreas: [
      "Relational data modeling and query optimization",
      "Asynchronous background processing and caching",
      "Role-based access control and audit-ready write paths",
    ],
    technologies: ["PostgreSQL", "Redis", "Celery", "REST APIs"],
  },
  {
    index: "04",
    title: "E-commerce Systems",
    summary:
      "Building digital commerce foundations spanning single-brand storefronts and multi-vendor marketplace operations.",
    focusAreas: [
      "Catalog, inventory, and pricing workflows",
      "Multi-vendor seller onboarding and order lifecycle management",
      "Mobile-first shopping and checkout usability",
    ],
    technologies: ["Multi-Vendor Marketplaces", "Django", "PostgreSQL", "Next.js"],
  },
  {
    index: "05",
    title: "SaaS Platforms",
    summary:
      "Developing multi-tenant cloud software designed for small and medium-sized businesses that need dependable daily operational tools.",
    focusAreas: [
      "Multi-tenant data isolation and permission models",
      "Operational dashboards and structured business records",
      "Modular feature flags and gradual rollout readiness",
    ],
    technologies: ["Python", "Django", "PostgreSQL", "React", "Redis"],
  },
  {
    index: "06",
    title: "Business Technology",
    summary:
      "Translating commercial goals and operational bottlenecks into practical software systems that create measurable leverage.",
    focusAreas: [
      "Digitizing manual operational and commercial workflows",
      "Aligning technology investments with unit economics",
      "Connecting customer-facing experiences with back-office systems",
    ],
    technologies: ["Process Digitization", "Operations Systems", "Analytics"],
  },
  {
    index: "07",
    title: "Technical Leadership",
    summary:
      "Leading product direction and engineering execution with an emphasis on clarity, accountability, and shipping things that work.",
    focusAreas: [
      "Architectural decision-making and pragmatic tradeoffs",
      "Cross-functional alignment between business and engineering",
      "Maintaining quality standards under startup constraints",
    ],
    technologies: ["Architecture Review", "Execution Discipline", "System Design"],
  },
];

export const CORE_TECHNOLOGIES = [
  "Python",
  "Django",
  "TypeScript",
  "React",
  "Next.js",
  "PostgreSQL",
  "Redis",
  "Celery",
  "REST APIs",
  "Tailwind CSS",
] as const;

// Only publish real, verified articles here. Keep empty until genuine articles are written.
export const INSIGHT_ARTICLES: InsightArticle[] = [];

export const INSIGHT_TOPICS = [
  {
    index: "01",
    title: "Building digital businesses from Nepal",
    description:
      "Practical perspectives on building durable technology companies and serving both local and global markets from Kathmandu.",
  },
  {
    index: "02",
    title: "Building multi-vendor marketplaces",
    description:
      "Lessons on marketplace architecture, merchant onboarding, catalog structure, and balancing first-party with third-party operations.",
  },
  {
    index: "03",
    title: "SaaS product development",
    description:
      "Designing multi-tenant software that solves everyday operational friction for small and medium-sized businesses.",
  },
  {
    index: "04",
    title: "Technology for small businesses",
    description:
      "Why pragmatic, low-friction software outperforms bloated enterprise tools for growing regional businesses.",
  },
  {
    index: "05",
    title: "Product architecture and development",
    description:
      "Pragmatic system design, relational modeling, security defaults, and avoiding premature over-engineering.",
  },
  {
    index: "06",
    title: "Entrepreneurship and execution",
    description:
      "Moving from hypothesis to working product, testing assumptions in the real world, and compounding execution over time.",
  },
] as const;

export const ABOUT_CONTENT = {
  introHeadline: "Building technology-driven businesses from concept to execution.",
  introLead:
    "I am Santosh Shrestha, a technology entrepreneur and product builder based in Kathmandu, Nepal. My work focuses on turning practical ideas into digital products and sustainable businesses.",
  biography: [
    "My work sits at the intersection of entrepreneurship, software engineering, and product development. Rather than treating technology as an end in itself, I use software as practical leverage to solve real operational and commercial problems.",
    "Across e-commerce, SaaS, and hospitality technology, I focus on building structured systems—from initial product definition and technical architecture through to working implementation.",
  ],
  journey: [
    "My entrepreneurial focus centers on identifying everyday friction in commerce and small-business operations, then designing digital products that address those gaps cleanly.",
    "Through independent ventures including Chaahiyo, Zorpido Cloud, and Zorpido Cafe—as well as international e-commerce project work—I continue to refine how technology, operations, and business strategy fit together.",
  ],
  technologyInterests: [
    "Multi-vendor e-commerce and digital marketplace systems",
    "Multi-tenant SaaS platforms for small and medium-sized businesses",
    "Backend systems architecture with Python, Django, PostgreSQL, Redis, and Celery",
    "Modern web interfaces built with React, Next.js, and TypeScript",
    "Practical digitization of retail, service, and hospitality operations",
  ],
  philosophy: [
    {
      index: "01",
      title: "Clarity before complexity",
      detail:
        "Good products start with a sharp understanding of the problem. Simple, reliable systems consistently outperform over-engineered abstractions.",
    },
    {
      index: "02",
      title: "Execution creates signal",
      detail:
        "Ideas only become meaningful once built and tested against real users, real workflows, and real operational constraints.",
    },
    {
      index: "03",
      title: "Build for durability",
      detail:
        "Clean architecture, sound fundamentals, and disciplined business thinking compound over time.",
    },
  ],
  verifiedResponsibilities: [
    {
      role: "Founder & Product Architect — Chaahiyo",
      scope:
        "Leading product strategy, platform architecture, and technical development for an independent e-commerce and multi-vendor marketplace.",
    },
    {
      role: "Founder & Systems Architect — Zorpido Cloud",
      scope:
        "Designing and developing a multi-tenant SaaS business management platform for SMEs.",
    },
    {
      role: "Founder & Product Builder — Zorpido Cafe",
      scope:
        "Developing a hospitality venture paired with digital restaurant operations and ordering systems.",
    },
    {
      role: "E-commerce Contributor — Hempmandu Australia",
      scope:
        "Contributing to e-commerce storefront development for an international Australian retail project.",
    },
  ],
  professionalInterests: [
    "Digital commerce infrastructure in emerging markets",
    "Operational software for SMEs",
    "Product architecture and technical leadership",
    "Long-term venture building and strategic partnerships",
  ],
} as const;

export function getProjectBySlug(slug: string): WorkProject | undefined {
  return WORK_PROJECTS.find((p) => p.slug === slug);
}

