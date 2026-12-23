import type { APIRequestContext, APIResponse } from "@playwright/test";
import { PNG_1x1 } from "../helpers/api";
import { expect, test } from "../helpers/fixtures";

const UPLOAD_PATH_PATTERN = /^\/uploads\/\d+-[0-9a-f]{8}\.png$/;
const MAX_UPLOAD_SIZE = 2 * 1024 * 1024;

function postUpload(
  request: APIRequestContext,
  multipart: Record<string, string | { name: string; mimeType: string; buffer: Buffer }>
): Promise<APIResponse> {
  return request.post("/api/admin/upload", { multipart });
}

test.describe("admin upload API", () => {
  test("uploads a PNG and returns a generated path", async ({ seed }) => {
    const uploaded = await seed.uploadImage({ name: "pixel.png", mimeType: "image/png", buffer: PNG_1x1 });

    expect(uploaded.path).toMatch(UPLOAD_PATH_PATTERN);
  });

  test("serves an uploaded image with the original bytes", async ({ request, seed }) => {
    const uploaded = await seed.uploadImage({ name: "pixel.png", mimeType: "image/png", buffer: PNG_1x1 });

    const response = await request.get(uploaded.path);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
    expect(response.headers()["cache-control"]).toContain("immutable");

    const body = await response.body();
    expect(body.equals(PNG_1x1)).toBe(true);
  });

  test("rejects a non-image mime type", async ({ request }) => {
    const response = await postUpload(request, {
      file: { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") }
    });

    expect(response.status()).toBe(400);
  });

  test("rejects a file larger than 2 MB", async ({ request }) => {
    const response = await postUpload(request, {
      file: {
        name: "too-large.png",
        mimeType: "image/png",
        buffer: Buffer.alloc(MAX_UPLOAD_SIZE + 1)
      }
    });

    expect(response.status()).toBe(400);
    expect((await response.text()).toLowerCase()).toContain("2 mb");
  });

  test("rejects a request without a file field", async ({ request }) => {
    const response = await postUpload(request, { other: "value" });

    expect(response.status()).toBe(400);
  });

  test("returns 404 for an unknown upload", async ({ request }) => {
    const response = await request.get("/uploads/does-not-exist.png");

    expect(response.status()).toBe(404);
  });

  test.describe("path traversal", () => {
    const traversalPaths = [
      "/uploads/..%2F..%2Fpackage.json",
      "/uploads/%2e%2e/%2e%2e/package.json",
      "/uploads/..%2f..%2f.data%2Fe2e%2Fdb.sqlite"
    ];

    for (const path of traversalPaths) {
      test(`does not expose files for ${path}`, async ({ request }) => {
        const response = await request.get(path);
        const body = await response.text();

        expect(response.status()).toBeGreaterThanOrEqual(400);
        expect(response.status()).toBeLessThan(500);
        expect(body).not.toContain('"name"');
        expect(body).not.toContain("SQLite format");
      });
    }
  });
});
