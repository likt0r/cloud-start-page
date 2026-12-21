import { expect, test } from "@playwright/test";
import { apiFetch, loginAs } from "./helpers/auth";

test("unauthenticated user logs in through the mock server and returns to /", async ({ page }) => {
  const baseURL = test.info().project.use.baseURL ?? "http://127.0.0.1:3101";
  const appOrigin = new URL(baseURL).origin;

  await page.goto("/");
  await page.waitForURL(/\/e2e\/authorize/);

  await expect(page.getByText("Mock OAuth2 Server Sign-in")).toBeVisible();
  const textboxes = page.getByRole("textbox");
  await textboxes.nth(0).fill("admin");
  await textboxes.nth(1).fill(JSON.stringify({ groups: ["cloud-admins"], preferred_username: "admin" }));
  await page.getByRole("button", { name: "Sign-in" }).click();

  await page.waitForURL((url) => url.origin === appOrigin && url.pathname === "/");
  await expect(page).toHaveURL(`${baseURL}/`);
  await expect(page.getByRole("banner")).toBeVisible();
});

test("deep link after login lands on /admin/settings", async ({ page }) => {
  test.fixme(true, "Bug #4");

  await loginAs(page, "admin", ["cloud-admins"], "/admin/settings");

  await expect(page).toHaveURL((url) => url.pathname === "/admin/settings");
  await expect(page.getByRole("heading", { name: "Admin — Site Settings" })).toBeVisible();
});

test("logout ends the OIDC session and protects the app again", async ({ page }) => {
  const baseURL = test.info().project.use.baseURL ?? "http://127.0.0.1:3101";
  const endsessionUrls: string[] = [];

  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/e2e/endsession") {
      endsessionUrls.push(request.url());
    }
  });

  await loginAs(page, "admin", ["cloud-admins"]);
  await page.getByRole("banner").getByRole("button", { name: "Logout" }).click();

  await page.waitForURL(/\/e2e\/authorize/);
  expect(endsessionUrls.length).toBeGreaterThan(0);
  const endsessionUrl = new URL(endsessionUrls[0]!);
  expect(endsessionUrl.searchParams.get("id_token_hint")).toBeTruthy();
  expect(endsessionUrl.searchParams.get("post_logout_redirect_uri")).toBe(`${baseURL}/`);

  await page.goto("/");
  await page.waitForURL(/\/e2e\/authorize/);
  await expect(page.getByRole("button", { name: "Sign-in" })).toBeVisible();

  await page.goto("/api/settings");
  const me = await apiFetch(page, "GET", "/api/me");
  expect(me.status).toBe(401);
});
