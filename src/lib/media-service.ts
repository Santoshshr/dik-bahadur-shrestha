import crypto from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { isDatabaseConfigured } from "./db";
import { isProductionEnvironment } from "./server-env";
import {
  countMediaReferences,
  deleteMediaAssetRecord,
  findMediaByUrl,
  listOrphanMediaAssets,
  recordMediaAsset,
} from "./db/repositories/media";
import {
  ALLOWED_IMAGE_MIMES,
  deleteObjectFromR2,
  detectImageSignature,
  extractR2ObjectKeyFromUrl,
  getMaxUploadBytes,
  isR2Configured,
  isSafeObjectKey,
  sanitizeMediaFolder,
  uploadObjectToR2,
  type MediaFolder,
} from "./r2";

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "ventures");
const SAFE_LOCAL_UPLOAD_URL_RE =
  /^\/uploads\/ventures\/[0-9a-f-]+\.(png|jpg|webp)$/;

export interface UploadMediaResult {
  url?: string;
  objectKey?: string;
  storage?: "r2" | "local";
  error?: string;
  status?: number;
}

export async function uploadMediaImage(input: {
  file: File;
  folder?: unknown;
}): Promise<UploadMediaResult> {
  const { file } = input;
  const maxBytes = getMaxUploadBytes();

  if (file.size === 0) {
    return { error: "Uploaded file is empty.", status: 400 };
  }
  if (file.size > maxBytes) {
    return {
      error: `Image exceeds maximum size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      status: 413,
    };
  }
  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    return {
      error: "Only PNG, JPEG, and WebP images are supported.",
      status: 400,
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageSignature(buffer);
  if (!detected || detected.mimeType !== file.type) {
    return {
      error: "File contents do not match a valid PNG, JPEG, or WebP image.",
      status: 400,
    };
  }

  const folder: MediaFolder = sanitizeMediaFolder(input.folder);

  // Production path: Cloudflare R2 (+ PostgreSQL media_assets tracking when DB is configured)
  if (isR2Configured()) {
    try {
      const { objectKey, publicUrl } = await uploadObjectToR2({
        buffer,
        ext: detected.ext,
        mimeType: detected.mimeType,
        folder,
      });

      if (isDatabaseConfigured()) {
        await recordMediaAsset({
          objectKey,
          publicUrl,
          folder,
          mimeType: detected.mimeType,
          sizeBytes: buffer.length,
        }).catch(() => {});
      }

      return { url: publicUrl, objectKey, storage: "r2" };
    } catch {
      return {
        error: "Failed to upload image to cloud storage.",
        status: 500,
      };
    }
  }

  // Production fail-closed: never fall back to local disk media storage in production
  if (isProductionEnvironment()) {
    return {
      error: "Cloudflare R2 media storage is not configured on the server.",
      status: 503,
    };
  }

  // Local development fallback only
  try {
    await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}.${detected.ext}`;
    await writeFile(path.join(LOCAL_UPLOAD_DIR, filename), buffer);
    return {
      url: `/uploads/ventures/${filename}`,
      storage: "local",
    };
  } catch {
    return {
      error:
        "Failed to save image locally. Configure Cloudflare R2 for cloud uploads.",
      status: 500,
    };
  }
}

async function isReferencedInLocalJsonStores(url: string): Promise<boolean> {
  const filenames = [
    "ventures-store.json",
    "skills-store.json",
    "frontend-content.json",
  ];
  for (const filename of filenames) {
    try {
      const content = await readFile(
        path.join(process.cwd(), "src", "data", filename),
        "utf-8"
      );
      if (content.includes(url)) return true;
    } catch {
      // Ignore missing files
    }
  }
  return false;
}

export interface DeleteMediaResult {
  deleted: boolean;
  reason?: "invalid" | "referenced" | "error";
  referenceCount?: number;
  error?: string;
}

/**
 * Safely deletes an uploaded image ONLY when no active database or local record references it.
 */
export async function deleteMediaSafely(input: {
  url: string;
}): Promise<DeleteMediaResult> {
  const url = input.url.trim();
  if (!url) {
    return { deleted: false, reason: "invalid", error: "Image URL is required." };
  }

  // 1. Check PostgreSQL references when configured
  if (isDatabaseConfigured()) {
    try {
      const refs = await countMediaReferences(url);
      if (refs > 0) {
        return {
          deleted: false,
          reason: "referenced",
          referenceCount: refs,
          error: "Image is still referenced by another record and cannot be deleted.",
        };
      }
    } catch {
      // Continue safely if tables not yet migrated
    }
  }

  // 2. Check local JSON references in local development only
  if (!isProductionEnvironment() && (await isReferencedInLocalJsonStores(url))) {
    return {
      deleted: false,
      reason: "referenced",
      referenceCount: 1,
      error: "Image is still referenced by an active record.",
    };
  }

  // 3. Production fail-closed: never fall back to local disk deletion in production
  if (isProductionEnvironment() && !isR2Configured()) {
    return {
      deleted: false,
      reason: "error",
      error: "Cloudflare R2 media storage is not configured on the server.",
    };
  }

  // 4. Delete from Cloudflare R2 if it's an R2 object
  if (isR2Configured()) {
    let objectKey = extractR2ObjectKeyFromUrl(url);
    if (!objectKey && isDatabaseConfigured()) {
      const record = await findMediaByUrl(url).catch(() => null);
      if (record && isSafeObjectKey(record.objectKey)) {
        objectKey = record.objectKey;
      }
    }

    if (objectKey) {
      try {
        await deleteObjectFromR2(objectKey);
        if (isDatabaseConfigured()) {
          await deleteMediaAssetRecord(objectKey).catch(() => {});
        }
        return { deleted: true };
      } catch {
        return {
          deleted: false,
          reason: "error",
          error: "Failed to delete object from cloud storage.",
        };
      }
    }
  }

  // 5. Local upload cleanup fallback (local development only)
  if (!isProductionEnvironment() && SAFE_LOCAL_UPLOAD_URL_RE.test(url)) {
    const filename = path.basename(url);
    try {
      await unlink(path.join(LOCAL_UPLOAD_DIR, filename));
    } catch {
      // Ignore if file already removed
    }
    return { deleted: true };
  }

  return {
    deleted: false,
    reason: "invalid",
    error: "Invalid or unmanaged media path.",
  };
}

export async function cleanupOrphanR2Media(): Promise<{
  checked: number;
  deleted: number;
}> {
  if (!isDatabaseConfigured() || !isR2Configured()) {
    return { checked: 0, deleted: 0 };
  }
  const orphans = await listOrphanMediaAssets();
  let deleted = 0;
  for (const asset of orphans) {
    if (!isSafeObjectKey(asset.objectKey)) continue;
    try {
      await deleteObjectFromR2(asset.objectKey);
      await deleteMediaAssetRecord(asset.objectKey);
      deleted += 1;
    } catch {
      // Continue safely on individual object errors
    }
  }
  return { checked: orphans.length, deleted };
}
