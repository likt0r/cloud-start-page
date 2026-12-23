import { expect, test } from "../helpers/fixtures";

test.describe("navigation", () => {
  test("header links navigate to admin, settings and user pages", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    const nav = header.getByRole("navigation").filter({ visible: true });

    await nav.getByRole("link", { name: "Services", exact: true }).click();
    await expect(page).toHaveURL("/admin");

    await nav.getByRole("link", { name: "Settings", exact: true }).click();
    await expect(page).toHaveURL("/admin/settings");

    await nav.getByRole("link", { name: "User", exact: true }).click();
    await expect(page).toHaveURL("/admin/user");
  });

  test("user page shows the bypass user and group", async ({ page }) => {
    await page.goto("/admin/user");
    const main = page.getByRole("main");

    await expect(main.getByText("dev-admin", { exact: true })).toBeVisible();
    await expect(main.getByText("cloud-admins", { exact: true })).toBeVisible();
  });

  test("clicking the logo or title navigates to the start page", async ({ page }) => {
    await page.goto("/admin/settings");
    const header = page.getByRole("banner");

    await header.getByRole("img", { name: "Logo" }).click();
    await expect(page).toHaveURL("/");

    await page.goto("/admin/settings");
    await header.getByRole("link", { name: /Cloud Start Page/ }).click();
    await expect(page).toHaveURL("/");
  });
});
