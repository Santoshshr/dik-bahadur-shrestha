import type { FrontendContent } from "../../../types/frontend-content";
import { dbQuery, withTransaction } from "../../db";

type SectionKey = keyof FrontendContent;

const REQUIRED_SECTIONS: SectionKey[] = [
  "profile",
  "home",
  "about",
  "expertise",
  "insights",
  "contact",
];

interface SiteContentRow {
  section_key: SectionKey;
  payload: unknown;
}

export async function dbGetFrontendContent(): Promise<FrontendContent | null> {
  const res = await dbQuery<SiteContentRow>(
    "SELECT section_key, payload FROM site_content"
  );
  if (res.rows.length < REQUIRED_SECTIONS.length) {
    return null;
  }

  const map = new Map<SectionKey, unknown>();
  for (const row of res.rows) {
    map.set(row.section_key, row.payload);
  }

  for (const key of REQUIRED_SECTIONS) {
    if (!map.has(key)) return null;
  }

  return {
    profile: map.get("profile") as FrontendContent["profile"],
    home: map.get("home") as FrontendContent["home"],
    about: map.get("about") as FrontendContent["about"],
    expertise: map.get("expertise") as FrontendContent["expertise"],
    insights: map.get("insights") as FrontendContent["insights"],
    contact: map.get("contact") as FrontendContent["contact"],
  };
}

export async function dbSaveFrontendContent(
  content: FrontendContent
): Promise<FrontendContent> {
  await withTransaction(async (client) => {
    for (const key of REQUIRED_SECTIONS) {
      await client.query(
        `INSERT INTO site_content (section_key, payload)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (section_key) DO UPDATE
           SET payload = EXCLUDED.payload`,
        [key, JSON.stringify(content[key])]
      );
    }
  });
  return content;
}
