import { expect, test } from "../helpers/fixtures";

test.describe("mobile navigation", () => {
  test("opens the mobile menu and navigates", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");

    // Desktop navigation is not visible on mobile.
    await expect(header.getByRole("navigation").filter({ visible: true })).toHaveCount(0);

    await header.getByRole("button", { name: "Open menu" }).click();

    const nav = page.getByRole("navigation").filter({ visible: true });
    await expect(nav.getByRole("link", { name: "Services", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Settings", exact: true })).toBeVisible();

    await nav.getByRole("link", { name: "Services", exact: true }).click();
    await expect(page).toHaveURL("/admin");
  });
});
