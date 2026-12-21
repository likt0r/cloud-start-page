import { expect, test } from "@playwright/test";

test("smoke: start page and admin are reachable @smoke", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toContainText("Cloud Start Page");

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Admin — Services" })).toBeVisible();
});
