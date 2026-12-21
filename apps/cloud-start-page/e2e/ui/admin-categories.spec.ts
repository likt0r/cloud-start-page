import { expect, test } from "../helpers/fixtures";

test.describe("admin categories", () => {
  test("shows an empty state when no categories exist", async ({ page }) => {
    await page.goto("/admin");

    await expect(page.getByRole("heading", { name: "Admin — Services" })).toBeVisible();
    await expect(page.getByText("No categories yet. Create one to get started.")).toBeVisible();
  });

  test("creates a category and keeps it after a reload", async ({ page }) => {
    await page.goto("/admin");

    await page.getByRole("button", { name: "New Category" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Title").fill("Infrastructure");
    await dialog.getByLabel("Icon").fill("i-lucide-server");
    await dialog.getByRole("button", { name: "Create", exact: true }).click();

    await expect(page.getByText("Category saved", { exact: true })).toBeVisible();
    const card = page.getByTestId("admin-category").filter({ hasText: "Infrastructure" });
    await expect(card).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("admin-category").filter({ hasText: "Infrastructure" })).toBeVisible();
  });

  test("does not save a category without a title", async ({ page }) => {
    await page.goto("/admin");

    await page.getByRole("button", { name: "New Category" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Icon").fill("i-lucide-server");
    await dialog.getByRole("button", { name: "Create", exact: true }).click();

    await expect(dialog.getByText("Required")).toBeVisible();
    await expect(page.getByTestId("admin-category")).toHaveCount(0);
  });

  test("edits a category and shows it on the start page", async ({ page, seed }) => {
    const category = await seed.createCategory({
      title: "Media",
      icon: "i-lucide-film",
      sortOrder: 1
    });
    await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });

    await page.goto("/admin");
    const card = page.getByTestId("admin-category").filter({ hasText: "Media" });
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: "Edit category" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Title").fill("Movies");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByText("Category saved", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-category").filter({ hasText: "Movies" })).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Movies", level: 2 })).toBeVisible();
  });

  test("deletes a category and cascades to its services", async ({ page, seed }) => {
    const category = await seed.createCategory({
      title: "Media",
      icon: "i-lucide-film",
      sortOrder: 1
    });
    await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Media", level: 2 })).toBeVisible();
    await expect(page.getByText("Jellyfin")).toBeVisible();

    await page.goto("/admin");
    const card = page.getByTestId("admin-category").filter({ hasText: "Media" });
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: "Delete category" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(page.getByText("Deleted", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-category").filter({ hasText: "Media" })).toHaveCount(0);

    await page.goto("/");
    await expect(page.getByText("Jellyfin")).toHaveCount(0);
    await expect(page.getByText("No services available.")).toBeVisible();
  });

  test("keeps a category when the delete dialog is cancelled", async ({ page, seed }) => {
    await seed.createCategory({ title: "Media", icon: "i-lucide-film" });

    await page.goto("/admin");
    const card = page.getByTestId("admin-category").filter({ hasText: "Media" });
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: "Delete category" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("admin-category").filter({ hasText: "Media" })).toBeVisible();
  });

  test("orders categories by sortOrder in admin and on the start page", async ({ page, seed }) => {
    const secondCategory = await seed.createCategory({
      title: "Second Category",
      icon: "i-lucide-film",
      sortOrder: 20
    });
    const firstCategory = await seed.createCategory({
      title: "First Category",
      icon: "i-lucide-folder",
      sortOrder: 10
    });
    await seed.createService({
      categoryId: firstCategory.id,
      name: "First Service",
      url: "https://first.example.com"
    });
    await seed.createService({
      categoryId: secondCategory.id,
      name: "Second Service",
      url: "https://second.example.com"
    });

    await page.goto("/");
    const homeHeadings = page.getByRole("heading", { level: 2 });
    await expect(homeHeadings).toHaveText(["First Category", "Second Category"]);

    await page.goto("/admin");
    const cards = page.getByTestId("admin-category");
    await expect(cards).toHaveCount(2);
    const cardTexts = await cards.allTextContents();
    expect(cardTexts[0]).toContain("First Category");
    expect(cardTexts[1]).toContain("Second Category");
  });
});
