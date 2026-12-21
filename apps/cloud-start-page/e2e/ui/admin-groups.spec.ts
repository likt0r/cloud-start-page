import { expect, test } from "../helpers/fixtures";

test.describe("admin groups", () => {
  test("creates a group and shows it in the table", async ({ page }) => {
    await page.goto("/admin");

    await page.getByRole("button", { name: "New Group" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Group Name").fill("media");
    await dialog.getByRole("button", { name: "Create", exact: true }).click();

    await expect(page.getByText("Group saved", { exact: true })).toBeVisible();
    await expect(page.getByRole("main").getByText("media", { exact: true })).toBeVisible();
  });

  test("shows a group as an option in the service modal", async ({ page, seed }) => {
    await seed.createGroup({ name: "media" });
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });

    await page.goto("/admin");
    const categoryCard = page.getByTestId("admin-category").filter({ hasText: "Jellyfin" });
    await expect(categoryCard).toBeVisible();

    await categoryCard.getByRole("button", { name: "Add Service" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const accessGroups = dialog.getByRole("button", { name: "Show popup" });
    await accessGroups.click();
    const option = page.getByRole("option", { name: "media" });
    await expect(option).toBeVisible();
    await option.click();
    await expect(accessGroups.getByText("media", { exact: true })).toBeVisible();
  });

  test("renames a group", async ({ page, seed }) => {
    await seed.createGroup({ name: "media" });

    await page.goto("/admin");
    await expect(page.getByRole("main").getByText("media", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Edit group" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Group Name").fill("media-renamed");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByText("Group saved", { exact: true })).toBeVisible();
    await expect(page.getByRole("main").getByText("media-renamed", { exact: true })).toBeVisible();
    await expect(page.getByRole("main").getByText("media", { exact: true })).toHaveCount(0);
  });

  test("deletes a group with confirmation", async ({ page, seed }) => {
    await seed.createGroup({ name: "media" });

    await page.goto("/admin");
    await expect(page.getByRole("main").getByText("media", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Delete group" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(page.getByText("Deleted", { exact: true })).toBeVisible();
    await expect(page.getByRole("main").getByText("media", { exact: true })).toHaveCount(0);
  });

  test("rejects a duplicate group name", async ({ page, seed }) => {
    test.fixme(true, "Bug #6");

    await seed.createGroup({ name: "media" });
    await page.goto("/admin");

    await page.getByRole("button", { name: "New Group" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Group Name").fill("media");
    await dialog.getByRole("button", { name: "Create", exact: true }).click();

    await expect(dialog.getByText(/already exists/i)).toBeVisible();
    await expect(page.getByRole("main").getByText("media", { exact: true })).toHaveCount(1);
  });
});
