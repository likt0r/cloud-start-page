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
    await expect(page.getByTestId("admin-group").filter({ hasText: "media" })).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("admin-group").filter({ hasText: "media" })).toBeVisible();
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
    const categoryCard = page.getByTestId("admin-category").filter({ hasText: "Media" });
    await expect(categoryCard).toBeVisible();

    await categoryCard.getByRole("button", { name: "Add Service" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const accessGroups = dialog.getByTestId("access-groups-select");
    await accessGroups.click();
    const option = page.getByRole("option", { name: "media" });
    await expect(option).toBeVisible();
    await option.click();
    await expect(accessGroups.getByText("media", { exact: true })).toBeVisible();
  });

  test("renames a group", async ({ page, seed }) => {
    await seed.createGroup({ name: "media" });

    await page.goto("/admin");
    const groupRow = page.getByTestId("admin-group").filter({ hasText: /^media$/ });
    await expect(groupRow).toBeVisible();

    await groupRow.getByRole("button", { name: "Edit group" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Group Name").fill("media-renamed");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByText("Group saved", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-group").filter({ hasText: "media-renamed" })).toBeVisible();
    await expect(page.getByTestId("admin-group").filter({ hasText: /^media$/ })).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId("admin-group").filter({ hasText: "media-renamed" })).toBeVisible();
    await expect(page.getByTestId("admin-group").filter({ hasText: /^media$/ })).toHaveCount(0);
  });

  test("deletes a group with confirmation", async ({ page, seed }) => {
    await seed.createGroup({ name: "media" });

    await page.goto("/admin");
    const groupRow = page.getByTestId("admin-group").filter({ hasText: "media" });
    await expect(groupRow).toBeVisible();

    await groupRow.getByRole("button", { name: "Delete group" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(page.getByText("Deleted", { exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-group").filter({ hasText: "media" })).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId("admin-group").filter({ hasText: "media" })).toHaveCount(0);
  });

  test("rejects a duplicate group name", async ({ page, seed }) => {
    await seed.createGroup({ name: "media" });
    await page.goto("/admin");

    await page.getByRole("button", { name: "New Group" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Group Name").fill("media");
    await dialog.getByRole("button", { name: "Create", exact: true }).click();

    await expect(dialog.getByText(/already exists/i)).toBeVisible();
    await expect(page.getByTestId("admin-group").filter({ hasText: "media" })).toHaveCount(1);
  });
});
