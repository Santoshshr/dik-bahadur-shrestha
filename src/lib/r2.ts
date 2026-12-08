import "server-only";
import crypto from "node:crypto";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { assertServerRuntime, getRequiredServerEnv } from "./server-env";

assertServerRuntime("r2");

export const ALLOWED_MEDIA_FOLDERS = [
  "ventures",
  "projects",
  "skills",
  "profile",
  "media",
] as const;

export type MediaFolder = (typeof ALLOWED_MEDIA_FOLDERS)[number];

const ALLOWED_FOLDER_SET = new Set<string>(ALLOWED_MEDIA_FOLDERS);
const SAFE_OBJECT_KEY_RE =
  /^(ventures|projects|skills|profile|media)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;

export const ALLOWED_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

let cachedClient: S3Client | null = null;

export function getMaxUploadBytes(): number {
  const mb = Number(process.env.R2_MAX_UPLOAD_MB || "5");
  const safeMb = Number.isFinite(mb) && mb >= 1 && mb <= 20 ? mb : 5;
  return Math.floor(safeMb * 1024 * 1024);
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      process.env.R2_PUBLIC_URL
  );
}

export function sanitizeMediaFolder(input: unknown): MediaFolder {
  if (typeof input === "string" && ALLOWED_FOLDER_SET.has(input.trim())) {
    return input.trim() as MediaFolder;
  }
  return "ventures";
}

export function detectImageSignature(buffer: Buffer): {
  ext: "png" | "jpg" | "webp";
  mimeType: "image/png" | "image/jpeg" | "image/webp";
} | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: "png", mimeType: "image/png" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mimeType: "image/jpeg" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mimeType: "image/webp" };
  }

  return null;
}

export function isSafeObjectKey(key: string): boolean {
  return SAFE_OBJECT_KEY_RE.test(key);
}

function getR2Client(): S3Client {
  if (!isR2Configured()) {
    throw new Error(
      "Cloudflare R2 storage is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL."
    );
  }
  if (!cachedClient) {
    const accountId = getRequiredServerEnv("R2_ACCOUNT_ID");
    const accessKeyId = getRequiredServerEnv("R2_ACCESS_KEY_ID");
    const secretAccessKey = getRequiredServerEnv("R2_SECRET_ACCESS_KEY");
    cachedClient = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }
  return cachedClient;
}

export function buildR2PublicUrl(objectKey: string): string {
  const base = (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, "");
  return `${base}/${objectKey}`;
}

export function extractR2ObjectKeyFromUrl(url: string): string | null {
  const base = (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, "");
  if (!base || !url.startsWith(`${base}/`)) return null;
  const key = url.slice(base.length + 1);
  return isSafeObjectKey(key) ? key : null;
}

export async function uploadObjectToR2(input: {
  buffer: Buffer;
  ext: "png" | "jpg" | "webp";
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  folder: MediaFolder;
}): Promise<{ objectKey: string; publicUrl: string }> {
  const client = getR2Client();
  const objectKey = `${input.folder}/${crypto.randomUUID()}.${input.ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: objectKey,
      Body: input.buffer,
      ContentType: input.mimeType,
      ContentDisposition: "inline",
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return {
    objectKey,
    publicUrl: buildR2PublicUrl(objectKey),
  };
}

export async function deleteObjectFromR2(objectKey: string): Promise<void> {
  if (!isSafeObjectKey(objectKey)) {
    throw new Error("Invalid R2 object key.");
  }
  const client = getR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: objectKey,
    })
  );
}

