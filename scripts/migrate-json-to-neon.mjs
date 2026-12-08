import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const ROOT = process.cwd();
const ALLOWED_FLAGS = new Set(["--dry-run", "--apply"]);
const cliArgs = process.argv.slice(2);
const unsupportedFlags = cliArgs.filter((arg) => !ALLOWED_FLAGS.has(arg));
const hasDryRunFlag = cliArgs.includes("--dry-run");
const hasApplyFlag = cliArgs.includes("--apply");

if (unsupportedFlags.length > 0) {
  console.error(
    `Unsupported flag(s): ${unsupportedFlags.join(", ")}. Allowed flags: --dry-run (default), --apply.`
  );
  process.exit(1);
}
if (hasDryRunFlag && hasApplyFlag) {
  console.error(
    "Conflicting flags: cannot pass both --dry-run and --apply."
  );
  process.exit(1);
}

const APPLY = hasApplyFlag;
const DRY_RUN = !APPLY;

const INITIAL_PROJECTS = [
  {
    slug: "chaahiyo",
    ventureSlug: "chaahiyo",
    name: "Chaahiyo",
    category: "E-commerce / Multi-vendor Marketplace",
    classification: "Personal Venture",
    shortDescription:
      "An independent online store and marketplace that sells its own products and helps local businesses sell online.",
    fullDescription:
      "Chaahiyo is an independent online retail business and multi-vendor marketplace. It sells its own products while giving local businesses a simple way to sell online.",
    role: "Founder & Product Architect",
    technologies: ["Python", "Django", "PostgreSQL", "React", "REST APIs", "Redis"],
    status: "In Development",
    publishState: "published",
    featured: true,
    displayOrder: 1,
  },
  {
    slug: "zorpido-cloud",
    ventureSlug: "zorpido-cloud",
    name: "Zorpido Cloud",
    category: "SaaS / Business Management",
    classification: "Personal Venture",
    shortDescription:
      "Cloud software that helps small and medium-sized businesses manage their daily operations in one place.",
    fullDescription:
      "Zorpido Cloud is cloud software built to help small and medium-sized businesses organize daily work, records, and team tasks in one reliable place.",
    role: "Founder & Systems Architect",
    technologies: ["Python", "Django", "PostgreSQL", "Redis", "Celery", "React", "TypeScript"],
    status: "In Development",
    publishState: "published",
    featured: true,
    displayOrder: 2,
  },
  {
    slug: "zorpido-cafe",
    ventureSlug: "zorpido-cafe",
    name: "Zorpido Cafe",
    category: "FoodTech / Restaurant Technology",
    classification: "Personal Venture",
    shortDescription:
      "A restaurant business paired with custom digital ordering and operations software.",
    fullDescription:
      "Zorpido Cafe combines a modern restaurant concept with custom software that simplifies ordering, kitchen coordination, and daily management.",
    role: "Founder & Product Builder",
    technologies: ["Next.js", "React", "TypeScript", "PostgreSQL", "REST APIs"],
    status: "In Development",
    publishState: "published",
    featured: true,
    displayOrder: 3,
  },
  {
    slug: "hempmandu-australia",
    ventureSlug: null,
    name: "Hempmandu Australia",
    category: "E-commerce / International Project",
    classification: "Client Project",
    shortDescription:
      "An online store built for an Australian retail business, focused on clear product presentation and smooth checkout.",
    fullDescription:
      "Hempmandu Australia is an e-commerce project built for an Australian retail business to showcase its products and support online shopping.",
    role: "E-commerce Developer & Technical Contributor",
    technologies: ["E-commerce Setup", "Frontend Web Development", "Responsive UI"],
    status: "Status Pending Verification",
    publishState: "published",
    featured: false,
    displayOrder: 4,
  },
];

/**
 * Complete case-study content keyed strictly by stable project slug
 * (sourced verbatim from src/data/portfolio.ts WORK_PROJECTS).
 */
const CASE_STUDIES_BY_SLUG = new Map([
  [
    "chaahiyo",
    {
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
      currentStatus:
        "In Development — Active personal venture currently being built and prepared for launch.",
      lessonsAndFuture: [
        "Keep seller onboarding simple. Clear daily tools matter more than extra features early on.",
        "Next steps include automated payout reports, delivery tracking, and sales insights for sellers.",
      ],
    },
  ],
  [
    "zorpido-cloud",
    {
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
      currentStatus:
        "In Development — Active personal software venture currently under development.",
      lessonsAndFuture: [
        "Business software works best when daily tasks take fewer clicks and numbers are always accurate.",
        "Continue testing core tools with real businesses before adding extra modules.",
      ],
    },
  ],
  [
    "zorpido-cafe",
    {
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
      currentStatus:
        "In Development — Active restaurant and food technology venture in progress.",
      lessonsAndFuture: [
        "In food businesses, great software only works when paired with disciplined physical service.",
        "Plan to add stock forecasting and daily performance tracking as operations grow.",
      ],
    },
  ],
  [
    "hempmandu-australia",
    {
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
      currentStatus:
        "Client Project — Final launch status, live link, and technical details are awaiting confirmation.",
      lessonsAndFuture: [
        "Early mobile checkout testing and clear project scope help international projects run smoothly.",
        "Simple handoff guides help client teams update products on their own.",
      ],
    },
  ],
]);

const REQUIRED_CASE_STUDY_STRING_FIELDS = [
  "overview",
  "roleSummary",
  "solutionAndImplementation",
  "currentStatus",
];

const REQUIRED_CASE_STUDY_ARRAY_FIELDS = [
  "objectives",
  "problemAndChallenges",
  "contributions",
  "lessonsAndFuture",
];

function validateProjectCaseStudies(projects) {
  for (const project of projects) {
    const cs = CASE_STUDIES_BY_SLUG.get(project.slug);
    if (!cs || typeof cs !== "object") {
      throw new Error(
        `Missing case-study mapping for project slug "${project.slug}".`
      );
    }
    for (const field of REQUIRED_CASE_STUDY_STRING_FIELDS) {
      if (typeof cs[field] !== "string" || cs[field].trim().length === 0) {
        throw new Error(
          `Project "${project.slug}" is missing required case-study string field "${field}".`
        );
      }
    }
    for (const field of REQUIRED_CASE_STUDY_ARRAY_FIELDS) {
      if (
        !Array.isArray(cs[field]) ||
        cs[field].length === 0 ||
        cs[field].some((item) => typeof item !== "string" || item.trim().length === 0)
      ) {
        throw new Error(
          `Project "${project.slug}" is missing required non-empty case-study array field "${field}".`
        );
      }
    }
    // Verify clean JSON serialization
    JSON.parse(JSON.stringify(cs));
  }
}

function detectMime(ext) {
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  return null;
}

function collectLocalUploads(ventures, skills, frontendContent) {
  /** @type {Map<string, string>} localUrl -> folder */
  const refs = new Map();
  const track = (url, folder) => {
    if (typeof url === "string" && url.startsWith("/uploads/ventures/")) {
      if (!refs.has(url)) refs.set(url, folder);
    }
  };

  for (const v of ventures) {
    if (v.deletedAt) continue;
    track(v.logoUrl, "ventures");
    track(v.coverImageUrl, "ventures");
    track(v.ogImageUrl, "ventures");
    for (const img of v.galleryImages ?? []) track(img, "ventures");
  }
  for (const s of skills) {
    if (s.deletedAt) continue;
    track(s.imageUrl, "skills");
  }
  track(frontendContent?.profile?.portraitUrl, "profile");

  return refs;
}

async function main() {
  const [venturesRaw, skillsRaw, contentRaw] = await Promise.all([
    readFile(path.join(ROOT, "src", "data", "ventures-store.json"), "utf-8"),
    readFile(path.join(ROOT, "src", "data", "skills-store.json"), "utf-8"),
    readFile(path.join(ROOT, "src", "data", "frontend-content.json"), "utf-8"),
  ]);

  const ventures = JSON.parse(venturesRaw);
  const skills = JSON.parse(skillsRaw);
  const frontendContent = JSON.parse(contentRaw);

  const activeVentures = ventures.filter((v) => !v.deletedAt);
  const activeSkills = skills.filter((s) => !s.deletedAt);
  const referencedUploads = collectLocalUploads(
    activeVentures,
    activeSkills,
    frontendContent
  );

  const uploadsDir = path.join(ROOT, "public", "uploads", "ventures");
  let diskFiles = [];
  try {
    diskFiles = (await readdir(uploadsDir)).filter((f) => !f.startsWith("."));
  } catch {
    diskFiles = [];
  }

  validateProjectCaseStudies(INITIAL_PROJECTS);

  console.log("=== Phase 3 Migration Summary ===");
  console.log(
    `Mode: ${DRY_RUN ? "DRY RUN (default — no DB or R2 writes; pass --apply for live migration)" : "LIVE MIGRATION (--apply enabled)"}`
  );
  console.log(`Ventures to migrate: ${activeVentures.length}`);
  console.log(`Projects to seed: ${INITIAL_PROJECTS.length}`);
  for (const p of INITIAL_PROJECTS) {
    const cs = CASE_STUDIES_BY_SLUG.get(p.slug);
    console.log(
      `  - project "${p.slug}" -> case_study validated (objectives: ${cs.objectives.length}, challenges: ${cs.problemAndChallenges.length}, contributions: ${cs.contributions.length}, lessons: ${cs.lessonsAndFuture.length})`
    );
  }
  console.log(`Skills to migrate: ${activeSkills.length}`);
  console.log(`Site content sections: ${Object.keys(frontendContent).length}`);
  console.log(`Local upload files on disk: ${diskFiles.length}`);
  console.log(`Referenced local uploads to move to R2: ${referencedUploads.size}`);

  for (const [localUrl, folder] of referencedUploads.entries()) {
    const filename = path.basename(localUrl);
    const exists = diskFiles.includes(filename);
    console.log(
      `  - ${localUrl} -> R2 folder "${folder}/" (${exists ? "file found" : "MISSING ON DISK!"})`
    );
    if (!exists) {
      throw new Error(`Referenced image missing on disk: ${localUrl}`);
    }
  }

  const unreferenced = diskFiles.filter(
    (f) => !referencedUploads.has(`/uploads/ventures/${f}`)
  );
  if (unreferenced.length > 0) {
    console.log(
      `Unreferenced local uploads (skipped, left untouched on disk): ${unreferenced.join(", ")}`
    );
  }

  if (DRY_RUN) {
    console.log("Dry run passed with 0 errors.");
    return;
  }

  // Validate required live credentials (prefer direct unpooled DB connection for migrations)
  const dbConnectionString =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const requiredEnv = [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET_NAME",
    "R2_PUBLIC_URL",
  ];
  const missing = requiredEnv.filter((k) => !process.env[k]);
  if (!dbConnectionString) {
    missing.unshift("DATABASE_URL_UNPOOLED (or DATABASE_URL)");
  }
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(", ")}`);
    process.exit(1);
  }

  const r2PublicBase = process.env.R2_PUBLIC_URL.replace(/\/+$/, "");
  const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
  });

  const pool = new Pool({ connectionString: dbConnectionString });
  /** @type {Map<string, { objectKey: string; publicUrl: string; folder: string; mimeType: string; sizeBytes: number }>} */
  const uploadedMap = new Map();

  try {
    // 1. Upload referenced local media to R2
    for (const [localUrl, folder] of referencedUploads.entries()) {
      const filename = path.basename(localUrl);
      const ext = path.extname(filename).toLowerCase();
      const mimeType = detectMime(ext);
      if (!mimeType) {
        throw new Error(`Unsupported file type for ${filename}`);
      }
      const buffer = await readFile(path.join(uploadsDir, filename));
      const objectKey = `${folder}/${filename}`;
      const publicUrl = `${r2PublicBase}/${objectKey}`;

      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key: objectKey,
          Body: buffer,
          ContentType: mimeType,
          ContentDisposition: "inline",
          CacheControl: "public, max-age=31536000, immutable",
        })
      );

      uploadedMap.set(localUrl, {
        objectKey,
        publicUrl,
        folder,
        mimeType,
        sizeBytes: buffer.length,
      });
      console.log(`Uploaded to R2: ${objectKey}`);
    }

    const rewriteUrl = (url) =>
      typeof url === "string" && uploadedMap.has(url)
        ? uploadedMap.get(url).publicUrl
        : (url ?? "");

    // 2. Transactional upsert into Neon PostgreSQL
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Record media assets
      for (const asset of uploadedMap.values()) {
        await client.query(
          `INSERT INTO media_assets (object_key, public_url, folder, mime_type, size_bytes)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (object_key) DO UPDATE
             SET public_url = EXCLUDED.public_url,
                 mime_type = EXCLUDED.mime_type,
                 size_bytes = EXCLUDED.size_bytes`,
          [
            asset.objectKey,
            asset.publicUrl,
            asset.folder,
            asset.mimeType,
            asset.sizeBytes,
          ]
        );
      }

      // Upsert ventures (preserve IDs)
      const ventureIdBySlug = new Map();
      for (const v of activeVentures) {
        const res = await client.query(
          `INSERT INTO ventures (
            id, name, slug, logo_url, cover_image_url, gallery_images,
            industry, short_description, full_description, role, business_model,
            website_url, social_urls, technology_stack, start_date, status,
            publish_state, featured, display_order, seo_title, seo_description, og_image_url
          ) VALUES (
            $1,$2,$3,$4,$5,$6::jsonb,
            $7,$8,$9,$10,$11,
            $12,$13::jsonb,$14::jsonb,$15,$16,
            $17,$18,$19,$20,$21,$22
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            slug = EXCLUDED.slug,
            logo_url = EXCLUDED.logo_url,
            cover_image_url = EXCLUDED.cover_image_url,
            gallery_images = EXCLUDED.gallery_images,
            industry = EXCLUDED.industry,
            short_description = EXCLUDED.short_description,
            full_description = EXCLUDED.full_description,
            role = EXCLUDED.role,
            business_model = EXCLUDED.business_model,
            website_url = EXCLUDED.website_url,
            social_urls = EXCLUDED.social_urls,
            technology_stack = EXCLUDED.technology_stack,
            start_date = EXCLUDED.start_date,
            status = EXCLUDED.status,
            publish_state = EXCLUDED.publish_state,
            featured = EXCLUDED.featured,
            display_order = EXCLUDED.display_order,
            seo_title = EXCLUDED.seo_title,
            seo_description = EXCLUDED.seo_description,
            og_image_url = EXCLUDED.og_image_url
          RETURNING id, slug`,
          [
            v.id,
            v.name,
            v.slug,
            rewriteUrl(v.logoUrl),
            rewriteUrl(v.coverImageUrl),
            JSON.stringify((v.galleryImages ?? []).map(rewriteUrl)),
            v.industry,
            v.shortDescription,
            v.fullDescription ?? "",
            v.role,
            v.businessModel ?? "",
            v.websiteUrl ?? "",
            JSON.stringify(v.socialUrls ?? {}),
            JSON.stringify(v.technologyStack ?? []),
            v.startDate ?? "",
            v.status,
            v.publishState,
            Boolean(v.featured),
            v.displayOrder,
            v.seoTitle ?? "",
            v.seoDescription ?? "",
            rewriteUrl(v.ogImageUrl),
          ]
        );
        ventureIdBySlug.set(res.rows[0].slug, res.rows[0].id);
      }

      // Upsert projects (mapped by stable slug with complete case_study JSONB)
      for (const p of INITIAL_PROJECTS) {
        const ventureId = p.ventureSlug
          ? (ventureIdBySlug.get(p.ventureSlug) ?? null)
          : null;
        const caseStudy = CASE_STUDIES_BY_SLUG.get(p.slug);
        if (!caseStudy) {
          throw new Error(`Missing case_study for project "${p.slug}".`);
        }
        await client.query(
          `INSERT INTO projects (
            venture_id, name, slug, category, classification,
            short_description, full_description, role, technologies,
            case_study, status, publish_state, featured, display_order,
            seo_title, seo_description
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12,$13,$14,$15,$16)
          ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE SET
            venture_id = EXCLUDED.venture_id,
            name = EXCLUDED.name,
            category = EXCLUDED.category,
            short_description = EXCLUDED.short_description,
            full_description = EXCLUDED.full_description,
            role = EXCLUDED.role,
            technologies = EXCLUDED.technologies,
            case_study = EXCLUDED.case_study,
            status = EXCLUDED.status,
            publish_state = EXCLUDED.publish_state,
            featured = EXCLUDED.featured,
            display_order = EXCLUDED.display_order,
            seo_title = EXCLUDED.seo_title,
            seo_description = EXCLUDED.seo_description`,
          [
            ventureId,
            p.name,
            p.slug,
            p.category,
            p.classification,
            p.shortDescription,
            p.fullDescription,
            p.role,
            JSON.stringify(p.technologies),
            JSON.stringify(caseStudy),
            p.status,
            p.publishState,
            p.featured,
            p.displayOrder,
            `${p.name} — Case Study`,
            p.shortDescription,
          ]
        );
      }

      // Upsert skills (preserve IDs)
      for (const s of activeSkills) {
        await client.query(
          `INSERT INTO skills (
            id, name, category, description, image_url, display_order, featured, published
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            category = EXCLUDED.category,
            description = EXCLUDED.description,
            image_url = EXCLUDED.image_url,
            display_order = EXCLUDED.display_order,
            featured = EXCLUDED.featured,
            published = EXCLUDED.published`,
          [
            s.id,
            s.name,
            s.category,
            s.description,
            rewriteUrl(s.imageUrl),
            s.displayOrder,
            Boolean(s.featured),
            Boolean(s.published),
          ]
        );
      }

      // Upsert site_content sections (rewriting portraitUrl if migrated)
      const migratedContent = {
        ...frontendContent,
        profile: {
          ...frontendContent.profile,
          portraitUrl: rewriteUrl(frontendContent.profile?.portraitUrl),
        },
      };

      for (const [sectionKey, payload] of Object.entries(migratedContent)) {
        await client.query(
          `INSERT INTO site_content (section_key, payload)
           VALUES ($1, $2::jsonb)
           ON CONFLICT (section_key) DO UPDATE
             SET payload = EXCLUDED.payload`,
          [sectionKey, JSON.stringify(payload)]
        );
      }

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }

    // 3. Verification counts & R2 URL checks
    const counts = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM ventures WHERE deleted_at IS NULL)::int AS ventures,
        (SELECT COUNT(*) FROM projects WHERE deleted_at IS NULL)::int AS projects,
        (SELECT COUNT(*) FROM skills WHERE deleted_at IS NULL)::int AS skills,
        (SELECT COUNT(*) FROM site_content)::int AS site_content,
        (SELECT COUNT(*) FROM media_assets)::int AS media_assets
    `);
    console.log("\n=== Neon Verification Counts ===");
    console.log(counts.rows[0]);

    for (const asset of uploadedMap.values()) {
      const res = await fetch(asset.publicUrl, { method: "HEAD" });
      console.log(
        `Verify R2 URL ${asset.objectKey}: HTTP ${res.status} (${res.ok ? "OK" : "CHECK R2 PUBLIC ACCESS"})`
      );
    }

    console.log("\nPhase 3 live migration completed successfully.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});

