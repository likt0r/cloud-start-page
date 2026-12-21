import { PNG_1x1 } from "../helpers/api";
import { expect, test } from "../helpers/fixtures";

test.describe("home page", () => {
  test("shows the empty state without data", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText("No services available.")).toBeVisible();
  });

  test("orders categories and services by sortOrder", async ({ page, seed }) => {
    const laterCategory = await seed.createCategory({
      title: "Later Category",
      icon: "i-lucide-film",
      sortOrder: 2
    });
    const firstCategory = await seed.createCategory({
      title: "First Category",
      icon: "i-lucide-folder",
      sortOrder: 1
    });

    await seed.createService({
      categoryId: firstCategory.id,
      name: "Second Service",
      url: "https://second.example.com",
      sortOrder: 2
    });
    await seed.createService({
      categoryId: firstCategory.id,
      name: "First Service",
      url: "https://first.example.com",
      sortOrder: 1
    });
    await seed.createService({
      categoryId: laterCategory.id,
      name: "Third Service",
      url: "https://third.example.com",
      sortOrder: 1
    });

    await page.goto("/");

    const regions = page.getByRole("main").getByRole("region");
    await expect(regions).toHaveCount(2);
    await expect(regions.nth(0)).toHaveAccessibleName("First Category");
    await expect(regions.nth(1)).toHaveAccessibleName("Later Category");

    const firstCategoryCards = regions.nth(0).getByRole("article");
    await expect(firstCategoryCards).toHaveCount(2);
    await expect(firstCategoryCards.nth(0)).toHaveAccessibleName("First Service");
    await expect(firstCategoryCards.nth(1)).toHaveAccessibleName("Second Service");
  });

  test("renders a service card with link, description and image", async ({ page, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const image = await seed.uploadImage({
      name: "jellyfin.png",
      mimeType: "image/png",
      buffer: PNG_1x1
    });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      description: "Movies and shows",
      imagePath: image.path
    });

    await page.goto("/");

    const card = page.getByRole("article", { name: service.name });
    await expect(card).toBeVisible();

    const link = card.getByRole("link");
    await expect(link).toHaveAttribute("href", service.url);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);

    await expect(card.getByText("Movies and shows")).toBeVisible();

    const logo = card.getByRole("img", { name: service.name });
    await expect(logo).toBeVisible();
    await expect
      .poll(() => logo.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  });

  test("renders companion apps linking to their store URL", async ({ page, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const storeUrl = "https://play.google.com/store/apps/details?id=org.jellyfin.mobile";

    await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      companionApps: [{ name: "Jellyfin Android", platform: "android", storeUrl }]
    });

    await page.goto("/");

    const appLink = page
      .getByRole("article", { name: "Jellyfin" })
      .getByRole("link", { name: "Jellyfin Android" });
    await expect(appLink).toBeVisible();
    await expect(appLink).toHaveAttribute("href", storeUrl);
  });

  test("filters services by the bypass user's cloud-admins group", async ({ page, seed }) => {
    const visibleCategory = await seed.createCategory({
      title: "Visible Category",
      icon: "i-lucide-eye",
      sortOrder: 1
    });
    const hiddenCategory = await seed.createCategory({
      title: "Hidden Category",
      icon: "i-lucide-eye-off",
      sortOrder: 2
    });

    await seed.createService({
      categoryId: visibleCategory.id,
      name: "Admin Service",
      url: "https://admin.example.com",
      accessGroups: ["cloud-admins"]
    });
    await seed.createService({
      categoryId: visibleCategory.id,
      name: "Media Service",
      url: "https://media.example.com",
      accessGroups: ["media"]
    });
    await seed.createService({
      categoryId: visibleCategory.id,
      name: "Open Service",
      url: "https://open.example.com"
    });
    await seed.createService({
      categoryId: hiddenCategory.id,
      name: "Hidden Media Service",
      url: "https://hidden.example.com",
      accessGroups: ["media"]
    });

    await page.goto("/");

    await expect(page.getByRole("article", { name: "Admin Service" })).toBeVisible();
    await expect(page.getByRole("article", { name: "Open Service" })).toBeVisible();
    await expect(page.getByRole("article", { name: "Media Service" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Hidden Category" })).toHaveCount(0);
  });

  test("shows a seeded service @smoke", async ({ page, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });

    await page.goto("/");

    await expect(page.getByRole("article", { name: "Jellyfin" })).toBeVisible();
  });
});
