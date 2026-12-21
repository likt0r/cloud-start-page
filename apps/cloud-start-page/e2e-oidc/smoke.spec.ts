import { expect, test } from "@playwright/test";
import { apiFetch, loginAs } from "./helpers/auth";

test("smoke: OIDC login as admin", async ({ page }) => {
  await loginAs(page, "admin", ["cloud-admins"]);

  await expect(page.getByRole("banner")).toContainText("Services");

  const me = await apiFetch<{ isAdmin: boolean; groups: string[] }>(page, "GET", "/api/me");
  expect(me.status).toBe(200);
  expect(me.body.isAdmin).toBe(true);
  expect(me.body.groups).toEqual(["cloud-admins"]);
});
