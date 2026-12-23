import { expect, test } from "../helpers/fixtures";

test("smoke: start page and admin are reachable @smoke", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toContainText("Cloud Start Page");
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Admin — Services" })).toBeVisible();
});
