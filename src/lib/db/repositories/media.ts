import { dbQuery } from "../../db";

export interface MediaAssetRecord {
  id: string;
  objectKey: string;
  publicUrl: string;
  folder: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

interface MediaRow {
  id: string;
  object_key: string;
  public_url: string;
  folder: string;
  mime_type: string;
  size_bytes: number;
  created_at: Date | string;
}

function mapRow(row: MediaRow): MediaAssetRecord {
  return {
    id: row.id,
    objectKey: row.object_key,
    publicUrl: row.public_url,
    folder: row.folder,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function recordMediaAsset(input: {
  objectKey: string;
  publicUrl: string;
  folder: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<MediaAssetRecord> {
  const res = await dbQuery<MediaRow>(
    `INSERT INTO media_assets (object_key, public_url, folder, mime_type, size_bytes)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (object_key) DO UPDATE
       SET public_url = EXCLUDED.public_url,
           mime_type = EXCLUDED.mime_type,
           size_bytes = EXCLUDED.size_bytes
     RETURNING *`,
    [
      input.objectKey,
      input.publicUrl,
      input.folder,
      input.mimeType,
      input.sizeBytes,
    ]
  );
  return mapRow(res.rows[0]);
}

export async function findMediaByUrl(
  publicUrl: string
): Promise<MediaAssetRecord | null> {
  const res = await dbQuery<MediaRow>(
    "SELECT * FROM media_assets WHERE public_url = $1 LIMIT 1",
    [publicUrl]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : null;
}

export async function findMediaByObjectKey(
  objectKey: string
): Promise<MediaAssetRecord | null> {
  const res = await dbQuery<MediaRow>(
    "SELECT * FROM media_assets WHERE object_key = $1 LIMIT 1",
    [objectKey]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : null;
}

/**
 * Counts how many active (non-deleted) records reference this media URL
 * across ventures, projects, skills, and site_content.
 */
export async function countMediaReferences(publicUrl: string): Promise<number> {
  const res = await dbQuery<{ total: string }>(
    `SELECT (
      (SELECT COUNT(*) FROM ventures
         WHERE deleted_at IS NULL
           AND (
             logo_url = $1
             OR cover_image_url = $1
             OR og_image_url = $1
             OR gallery_images @> to_jsonb($1::text)
           ))
      +
      (SELECT COUNT(*) FROM projects
         WHERE deleted_at IS NULL
           AND (
             og_image_url = $1
             OR images @> to_jsonb($1::text)
           ))
      +
      (SELECT COUNT(*) FROM skills
         WHERE deleted_at IS NULL
           AND image_url = $1)
      +
      (SELECT COUNT(*) FROM site_content
         WHERE payload::text LIKE '%' || $1 || '%')
    )::text AS total`,
    [publicUrl]
  );
  return Number(res.rows[0]?.total ?? 0);
}

export async function deleteMediaAssetRecord(objectKey: string): Promise<void> {
  await dbQuery("DELETE FROM media_assets WHERE object_key = $1", [objectKey]);
}

export async function listOrphanMediaAssets(): Promise<MediaAssetRecord[]> {
  const res = await dbQuery<MediaRow>(
    "SELECT * FROM media_assets ORDER BY created_at DESC LIMIT 200"
  );
  const assets = res.rows.map(mapRow);
  const orphans: MediaAssetRecord[] = [];
  for (const asset of assets) {
    const refs = await countMediaReferences(asset.publicUrl);
    if (refs === 0) {
      orphans.push(asset);
    }
  }
  return orphans;
}
