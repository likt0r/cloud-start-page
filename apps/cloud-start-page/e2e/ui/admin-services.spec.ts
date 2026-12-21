import type { Locator, Page } from "@playwright/test";
import { PNG_1x1 } from "../helpers/api";
import { expect, test } from "../helpers/fixtures";

async function openCreateService(page: Page, categoryTitle: string) {
  const category = page.getByTestId("admin-category").filter({ hasText: categoryTitle });
  await expect(category).toBeVisible();
  await category.getByRole("button", { name: "Add Service" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

async function uploadLogo(dialog: Locator) {
  await dialog.getByLabel("Logo").setInputFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: PNG_1x1
  });

  await expect(dialog.getByText("logo.png")).toBeVisible();
  const preview = dialog.getByRole("img");
  await expect(preview).toBeVisible();
  await expect
    .poll(() => preview.evaluate((element) => (element as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await expect(dialog.getByRole("button", { name: "Create", exact: true })).toBeEnabled();
}

async function createService(
  page: Page,
  options: {
    categoryTitle: string;
    name: string;
    url: string;
    description?: string;
    withImage?: boolean;
  }
) {
  const dialog = await openCreateService(page, options.categoryTitle);
  await dialog.getByLabel("Name").fill(options.name);
  await dialog.getByLabel("URL").fill(options.url);
  if (options.description) {
    await dialog.getByLabel("Description").fill(options.description);
  }
  if (options.withImage) {
    await uploadLogo(dialog);
  }

  await dialog.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByText("Service saved", { exact: true })).toBeVisible();
}

async function selectCategory(page: Page, dialog: Locator, name: string) {
  await dialog.getByLabel("Category").click();
  await page.getByRole("option", { name, exact: true }).click();
}

async function selectAccessGroup(page: Page, dialog: Locator, name: string) {
  await dialog.getByLabel("Access Groups").click();
  await page.getByRole("option", { name, exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(dialog.getByText(name, { exact: true })).toBeVisible();
}

test.describe("admin services", () => {
  test("creates a service with an uploaded image in a category", async ({ page, seed }) => {
    await seed.createCategory({ title: "Media", icon: "i-lucide-film" });

    await page.goto("/admin");
    await createService(page, {
      categoryTitle: "Media",
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      description: "Movies and shows",
      withImage: true
    });

    const row = page.getByTestId("admin-service").filter({ hasText: "Jellyfin" });
    await expect(row).toBeVisible();
    await expect(row.getByText("https://jellyfin.example.com")).toBeVisible();
    await expect(row.getByText("Movies and shows")).toBeVisible();
    await expect(row.getByRole("img", { name: "Jellyfin" })).toBeVisible();

    await page.goto("/");
    const card = page.getByRole("article", { name: "Jellyfin" });
    await expect(card).toBeVisible();
    await expect(card.getByText("Movies and shows")).toBeVisible();

    const image = card.getByRole("img", { name: "Jellyfin" });
    await expect(image).toBeVisible();
    await expect
      .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  });

  test("requires name and url before saving", async ({ page, seed }) => {
    await seed.createCategory({ title: "Media", icon: "i-lucide-film" });

    await page.goto("/admin");
    const dialog = await openCreateService(page, "Media");
    const createButton = dialog.getByRole("button", { name: "Create", exact: true });

    await createButton.click();
    await expect(dialog.getByText("Required", { exact: true })).toHaveCount(2);
    await expect(page.getByTestId("admin-service")).toHaveCount(0);

    await dialog.getByLabel("Name").fill("Jellyfin");
    await createButton.click();
    await expect(dialog.getByText("Required", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-service")).toHaveCount(0);

    await dialog.getByLabel("Name").fill("");
    await dialog.getByLabel("URL").fill("https://jellyfin.example.com");
    await createButton.click();
    await expect(dialog.getByText("Required", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-service")).toHaveCount(0);
    await expect(page.getByText("Service saved", { exact: true })).toHaveCount(0);
  });

  test("shows an error and no image for a non-image upload", async ({ page, seed }) => {
    await seed.createCategory({ title: "Media", icon: "i-lucide-film" });

    await page.goto("/admin");
    const dialog = await openCreateService(page, "Media");

    await dialog.getByLabel("Logo").setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("hello")
    });

    await expect(dialog.getByText(/File must be an image/)).toBeVisible();
    await expect(dialog.getByRole("img")).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Remove image" })).toHaveCount(0);
  });

  test("removes an uploaded image and saves without it", async ({ page, seed }) => {
    await seed.createCategory({ title: "Media", icon: "i-lucide-film" });

    await page.goto("/admin");
    await createService(page, {
      categoryTitle: "Media",
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      withImage: true
    });

    await page.goto("/");
    await expect(page.getByRole("article", { name: "Jellyfin" }).getByRole("img")).toBeVisible();

    await page.goto("/admin");
    const row = page.getByTestId("admin-service").filter({ hasText: "Jellyfin" });
    await row.getByRole("button", { name: "Edit service" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("img", { name: "Jellyfin" })).toBeVisible();

    await dialog.getByRole("button", { name: "Remove image" }).click();
    await expect(dialog.getByRole("button", { name: "Remove image" })).toHaveCount(0);
    await expect(dialog.getByRole("img")).toHaveCount(0);

    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Service saved", { exact: true })).toBeVisible();

    await page.goto("/");
    const card = page.getByRole("article", { name: "Jellyfin" });
    await expect(card).toBeVisible();
    await expect(card.getByRole("img")).toHaveCount(0);
  });

  test("edits a service and moves it to another category", async ({ page, seed }) => {
    await seed.createCategory({ title: "Media", icon: "i-lucide-film", sortOrder: 1 });
    await seed.createCategory({ title: "Utilities", icon: "i-lucide-wrench", sortOrder: 2 });

    await page.goto("/admin");
    await createService(page, {
      categoryTitle: "Media",
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });

    const row = page.getByTestId("admin-service").filter({ hasText: "Jellyfin" });
    await row.getByRole("button", { name: "Edit service" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Name").fill("Jellyfin Updated");
    await selectCategory(page, dialog, "Utilities");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByText("Service saved", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-service").filter({ hasText: "Jellyfin Updated" })).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("article", { name: "Jellyfin Updated" })).toBeVisible();
    await expect(page.getByRole("article", { name: "Jellyfin", exact: true })).toHaveCount(0);

    const utilities = page.getByRole("main").getByRole("region", { name: "Utilities" });
    await expect(utilities).toBeVisible();
    await expect(utilities.getByRole("article", { name: "Jellyfin Updated" })).toBeVisible();
    await expect(page.getByRole("main").getByRole("region", { name: "Media" })).toHaveCount(0);
  });

  test("filters a service by assigned access groups", async ({ page, seed }) => {
    await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    await seed.createGroup({ name: "media" });

    await page.goto("/admin");
    await expect(page.getByText("media", { exact: true })).toBeVisible();
    await createService(page, {
      categoryTitle: "Media",
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });

    await page.goto("/");
    await expect(page.getByRole("article", { name: "Jellyfin" })).toBeVisible();

    await page.goto("/admin");
    await expect(page.getByText("media", { exact: true })).toBeVisible();
    let row = page.getByTestId("admin-service").filter({ hasText: "Jellyfin" });
    await row.getByRole("button", { name: "Edit service" }).click();

    let dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await selectAccessGroup(page, dialog, "media");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Service saved", { exact: true })).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("article", { name: "Jellyfin" })).toHaveCount(0);
    await expect(page.getByText("No services available.")).toBeVisible();

    await seed.createGroup({ name: "cloud-admins" });
    await page.goto("/admin");
    await expect(page.getByText("cloud-admins", { exact: true })).toBeVisible();
    row = page.getByTestId("admin-service").filter({ hasText: "Jellyfin" });
    await row.getByRole("button", { name: "Edit service" }).click();

    dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("media", { exact: true })).toBeVisible();
    await selectAccessGroup(page, dialog, "cloud-admins");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Service saved", { exact: true })).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("article", { name: "Jellyfin" })).toBeVisible();
  });

  test("deletes a service after confirmation", async ({ page, seed }) => {
    page.on("requestfailed", (req) => console.log("REQFAIL", req.method(), req.url(), req.failure()?.errorText));
    page.on("console", (msg) => console.log("CONSOLE", msg.type(), msg.text()));
    page.on("response", async (res) => { if (res.url().includes('/api/') && res.status() >= 400) console.log("APIERR", res.status(), res.url(), await res.text().catch(()=>'') ); });
    await seed.createCategory({ title: "Media", icon: "i-lucide-film" });

    await page.goto("/admin");
    await createService(page, {
      categoryTitle: "Media",
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });

    const row = page.getByTestId("admin-service").filter({ hasText: "Jellyfin" });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Delete service" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(page.getByText("Deleted", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-service").filter({ hasText: "Jellyfin" })).toHaveCount(0);

    await page.goto("/");
    await expect(page.getByRole("article", { name: "Jellyfin" })).toHaveCount(0);
    await expect(page.getByText("No services available.")).toBeVisible();
  });
});
