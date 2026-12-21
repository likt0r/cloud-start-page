import { test, type Page } from "@playwright/test";

export interface ApiResult<T = unknown> {
  status: number;
  body: T;
}

export async function loginAs(
  page: Page,
  username: string,
  groups: string[] = [],
  startPath = "/"
): Promise<void> {
  const baseURL = test.info().project.use.baseURL ?? "http://127.0.0.1:3101";
  const appOrigin = new URL(baseURL).origin;

  await page.goto(startPath);
  await page.waitForURL(/\/e2e\/authorize/);

  await page.locator('input[name="username"]').fill(username);
  await page
    .locator('textarea[name="claims"]')
    .fill(JSON.stringify({ groups, preferred_username: username }));
  await page.getByRole("button", { name: "Sign-in" }).click();

  await page.waitForURL((url) => url.origin === appOrigin && !url.pathname.startsWith("/auth/"));
}

export async function apiFetch<T = unknown>(
  page: Page,
  method: string,
  url: string,
  body?: unknown
): Promise<ApiResult<T>> {
  const result = await page.evaluate(
    async ({ method, url, body }) => {
      const response = await fetch(url, {
        method,
        ...(body !== undefined && {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        })
      });
      const text = await response.text();
      let parsed: unknown = null;
      if (text) {
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = text;
        }
      }
      return { status: response.status, body: parsed };
    },
    { method, url, body }
  );

  return result as ApiResult<T>;
}
