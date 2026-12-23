import { PNG_1x1 } from "../helpers/api";
import { expect, test } from "../helpers/fixtures";

test.describe("admin settings", () => {
  test("changes the page title and shows it in the header after a reload and on the start page", async ({
    page
  }) => {
    await page.goto("/admin/settings");

    await page.getByLabel("Page Title").fill("My Cloud Portal");
    await page.getByRole("button", { name: "Save Settings" }).click();

    await expect(page.getByText("Settings saved", { exact: true })).toBeVisible();
    await expect(page.getByRole("banner").getByText("My Cloud Portal")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("banner").getByText("My Cloud Portal")).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("banner").getByText("My Cloud Portal")).toBeVisible();
  });

  test("changes the login button text and keeps it after a reload and in the settings API", async ({
    page,
    request
  }) => {
    await page.goto("/admin/settings");

    await page.getByLabel("Login Button Text").fill("Sign in with SSO");
    await page.getByRole("button", { name: "Save Settings" }).click();

    await expect(page.getByText("Settings saved", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Login Button Text")).toHaveValue("Sign in with SSO");

    await page.reload();
    await expect(page.getByLabel("Login Button Text")).toHaveValue("Sign in with SSO");

    const response = await request.get("/api/settings");
    expect(response.status()).toBe(200);
    const settings = (await response.json()) as { loginButtonText: string };
    expect(settings.loginButtonText).toBe("Sign in with SSO");
  });

  test("uploads a logo and shows it in the header", async ({ page }) => {
    await page.goto("/admin/settings");

    await page.getByLabel("Logo", { exact: true }).setInputFiles({
      name: "logo.png",
      mimeType: "image/png",
      buffer: PNG_1x1
    });

    const preview = page.getByRole("img", { name: "Logo preview", exact: true });
    await expect(preview).toHaveAttribute("src", /^\/uploads\/[^/]+\.png$/);

    await page.getByRole("button", { name: "Save Settings" }).click();
    await expect(page.getByText("Settings saved", { exact: true })).toBeVisible();

    const headerLogo = page.getByRole("banner").getByRole("img", { name: "Logo" });
    await expect(headerLogo).toHaveAttribute("src", /^\/uploads\/[^/]+\.png$/);
    await expect
      .poll(() => headerLogo.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);

    await page.reload();
    await expect(headerLogo).toHaveAttribute("src", /^\/uploads\/[^/]+\.png$/);
    await expect
      .poll(() => headerLogo.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);

    await page.goto("/");
    await expect(headerLogo).toHaveAttribute("src", /^\/uploads\/[^/]+\.png$/);
    await expect
      .poll(() => headerLogo.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  });
});
