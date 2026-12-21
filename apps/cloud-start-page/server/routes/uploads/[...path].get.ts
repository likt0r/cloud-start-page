import { createReadStream, existsSync, statSync } from "node:fs";
import { extname } from "node:path";
import { EXT_TO_MIME, resolveUploadPath } from "../../utils/uploads";

export default defineEventHandler((event) => {
  const { uploadDir } = useRuntimeConfig(event);
  const param = getRouterParam(event, "path") ?? "";

  const filePath = resolveUploadPath(uploadDir, param);

  // Prevent path traversal
  if (!filePath) {
    throw createError({ statusCode: 403 });
  }

  if (!existsSync(filePath)) {
    throw createError({ statusCode: 404 });
  }

  const ext = extname(filePath).toLowerCase();
  const stat = statSync(filePath);
  setResponseHeader(event, "Content-Type", EXT_TO_MIME[ext] ?? "application/octet-stream");
  setResponseHeader(event, "Content-Length", stat.size);
  setResponseHeader(event, "Cache-Control", "public, max-age=31536000, immutable");

  return sendStream(event, createReadStream(filePath));
});
