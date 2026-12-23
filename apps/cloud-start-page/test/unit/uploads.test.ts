import { describe, expect, it } from "vitest";
import { join, resolve } from "node:path";
import {
  EXT_TO_MIME,
  MAX_UPLOAD_SIZE,
  MIME_TO_EXT,
  resolveUploadPath,
  validateUpload
} from "../../server/utils/uploads";

describe("validateUpload", () => {
  it.each([
    ["image/jpeg", ".jpg"],
    ["image/png", ".png"],
    ["image/gif", ".gif"],
    ["image/webp", ".webp"],
    ["image/svg+xml", ".svg"],
    ["image/avif", ".avif"]
  ])("maps %s to %s", (mime, ext) => {
    expect(validateUpload({ data: Buffer.from("x"), type: mime })).toEqual({ ext });
    expect(EXT_TO_MIME[ext]).toBe(mime);
    expect(MIME_TO_EXT[mime]).toBe(ext);
  });

  it.each(["text/plain", "image/bmp"])("rejects %s", (mime) => {
    expect(() => validateUpload({ data: Buffer.from("x"), type: mime })).toThrow(
      "File must be an image (JPEG, PNG, GIF, WebP, SVG, AVIF)"
    );
  });

  it("rejects a missing file", () => {
    expect(() => validateUpload(undefined)).toThrow("No file provided");
  });

  it("rejects an empty buffer", () => {
    expect(() => validateUpload({ data: Buffer.alloc(0), type: "image/png" })).toThrow("No file provided");
  });

  it("accepts exactly 2 MB", () => {
    expect(validateUpload({ data: Buffer.alloc(MAX_UPLOAD_SIZE), type: "image/png" })).toEqual({
      ext: ".png"
    });
  });

  it("rejects 2 MB + 1 byte", () => {
    expect(() => validateUpload({ data: Buffer.alloc(MAX_UPLOAD_SIZE + 1), type: "image/png" })).toThrow(
      "File exceeds 2 MB limit"
    );
  });
});

describe("resolveUploadPath", () => {
  const uploadDir = "/srv/uploads";

  it("resolves a normal file name", () => {
    expect(resolveUploadPath(uploadDir, "logo.png")).toBe(join(uploadDir, "logo.png"));
  });

  it("resolves a subfolder", () => {
    expect(resolveUploadPath(uploadDir, "nested/logo.png")).toBe(join(uploadDir, "nested/logo.png"));
  });

  it.each(["../x", "../../etc/passwd", "/etc/passwd", "a/../../x", ""])("rejects %j", (param) => {
    expect(resolveUploadPath(uploadDir, param)).toBeNull();
  });

  it("rejects prefix tricks", () => {
    expect(resolveUploadPath(uploadDir, "../uploads-evil/x.png")).toBeNull();
    expect(resolveUploadPath(uploadDir, resolve(uploadDir, "../uploads-evil/x.png"))).toBeNull();
  });
});
