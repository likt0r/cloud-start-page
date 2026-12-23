import { expect, test } from "../helpers/fixtures";

test.describe("admin companion apps", () => {
  test("creates a companion app and shows it on the start page", async ({ page, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });
    const storeUrl = "https://play.google.com/store/apps/details?id=org.jellyfin.mobile";

    await page.goto("/admin");
    const serviceGroup = page.getByTestId("admin-service-group").filter({ hasText: "Jellyfin" });
    await expect(serviceGroup).toBeVisible();

    await serviceGroup.getByRole("button", { name: "Add App" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Name").fill("Jellyfin Android");
    await dialog.getByLabel("Platform").click();
    await page.getByRole("option", { name: "Android (Play Store)" }).click();
    await dialog.getByLabel("Store URL").fill(storeUrl);
    await dialog.getByRole("button", { name: "Create", exact: true }).click();

    await expect(page.getByText("App saved", { exact: true })).toBeVisible();
    const appRow = page.getByTestId("admin-companion-app").filter({ hasText: "Jellyfin Android" });
    await expect(appRow).toBeVisible();

    await page.goto("/");
    const card = page.getByRole("article", { name: service.name });
    const appLink = card.getByRole("link", { name: "Jellyfin Android" });
    await expect(appLink).toBeVisible();
    await expect(appLink).toHaveAttribute("href", storeUrl);
  });

  test("edits a companion app and shows the new name on the start page", async ({ page, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      companionApps: [
        {
          name: "Jellyfin Android",
          platform: "android",
          storeUrl: "https://play.google.com/store/apps/details?id=org.jellyfin.mobile"
        }
      ]
    });

    await page.goto("/admin");
    const appRow = page.getByTestId("admin-companion-app").filter({ hasText: "Jellyfin Android" });
    await expect(appRow).toBeVisible();

    await appRow.getByRole("button", { name: "Edit app" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Name").fill("Jellyfin Mobile");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByText("App saved", { exact: true })).toBeVisible();
    await expect(
      page.getByTestId("admin-companion-app").filter({ hasText: "Jellyfin Mobile" })
    ).toBeVisible();

    await page.goto("/");
    const card = page.getByRole("article", { name: service.name });
    await expect(card.getByRole("link", { name: "Jellyfin Mobile" })).toBeVisible();
    await expect(card.getByRole("link", { name: "Jellyfin Android" })).toHaveCount(0);
  });

  test("deletes a companion app with confirmation", async ({ page, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      companionApps: [
        {
          name: "Jellyfin Android",
          platform: "android",
          storeUrl: "https://play.google.com/store/apps/details?id=org.jellyfin.mobile"
        }
      ]
    });

    await page.goto("/");
    await expect(
      page.getByRole("article", { name: service.name }).getByRole("link", { name: "Jellyfin Android" })
    ).toBeVisible();

    await page.goto("/admin");
    const appRow = page.getByTestId("admin-companion-app").filter({ hasText: "Jellyfin Android" });
    await expect(appRow).toBeVisible();

    await appRow.getByRole("button", { name: "Delete app" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(page.getByText("Deleted", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-companion-app")).toHaveCount(0);

    await page.goto("/");
    await expect(
      page.getByRole("article", { name: service.name }).getByRole("link", { name: "Jellyfin Android" })
    ).toHaveCount(0);
  });
});
