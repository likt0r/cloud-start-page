import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { validateUpload } from "../../utils/uploads";

export default defineEventHandler(async (event) => {
  const { uploadDir } = useRuntimeConfig(event);
  const parts = await readMultipartFormData(event);

  const filePart = parts?.find((p) => p.name === "file");
  const { ext } = validateUpload(filePart);
  const data = filePart!.data!;

  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;

  mkdirSync(uploadDir, { recursive: true });
  writeFileSync(join(uploadDir, filename), data);

  return { path: `/uploads/${filename}` };
});
