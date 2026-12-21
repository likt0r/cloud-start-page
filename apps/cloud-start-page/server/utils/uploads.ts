import { createError } from "h3";
import { resolve, sep } from "node:path";

export const MAX_UPLOAD_SIZE = 2 * 1024 * 1024; // 2 MB

export const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/avif": ".avif"
};

export const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".avif": "image/avif"
};

export interface UploadPart {
  data?: Buffer;
  type?: string;
  filename?: string;
}

export function validateUpload(part: UploadPart | undefined): { ext: string } {
  if (!part?.data || part.data.length === 0) {
    throw createError({ statusCode: 400, message: "No file provided" });
  }

  const mime = part.type ?? "";
  if (!mime.startsWith("image/") || !MIME_TO_EXT[mime]) {
    throw createError({
      statusCode: 400,
      message: "File must be an image (JPEG, PNG, GIF, WebP, SVG, AVIF)"
    });
  }

  if (part.data.length > MAX_UPLOAD_SIZE) {
    throw createError({ statusCode: 400, message: "File exceeds 2 MB limit" });
  }

  return { ext: MIME_TO_EXT[mime]! };
}

export function resolveUploadPath(uploadDir: string, param: string): string | null {
  if (!param) return null;

  const absUploadDir = resolve(uploadDir);
  const filePath = resolve(absUploadDir, param);

  // Prevent path traversal, including sibling directories sharing the prefix
  if (!filePath.startsWith(absUploadDir + sep)) {
    return null;
  }

  return filePath;
}
