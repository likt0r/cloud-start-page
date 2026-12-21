import { expect, test } from "../helpers/fixtures";

interface SiteSettings {
  id: number;
  pageTitle: string;
  loginButtonText: string;
  logoPath: string;
  logoSmallPath: string;
}

test.describe("admin settings API", () => {
  test("updates trimmed values and exposes them publicly", async ({ request }) => {
    const response = await request.put("/api/admin/settings", {
      data: {
        pageTitle: "  My Cloud  ",
        loginButtonText: "  Sign in  ",
        logoPath: "/uploads/logo.png",
        logoSmallPath: "/uploads/logo-small.png"
      }
    });
    expect(response.status()).toBe(200);
    const updated = (await response.json()) as SiteSettings;
    expect(updated).toMatchObject({
      pageTitle: "My Cloud",
      loginButtonText: "Sign in",
      logoPath: "/uploads/logo.png",
      logoSmallPath: "/uploads/logo-small.png"
    });

    const publicResponse = await request.get("/api/settings");
    expect(publicResponse.status()).toBe(200);
    const settings = (await publicResponse.json()) as SiteSettings;
    expect(settings).toMatchObject({
      pageTitle: "My Cloud",
      loginButtonText: "Sign in",
      logoPath: "/uploads/logo.png",
      logoSmallPath: "/uploads/logo-small.png"
    });
  });

  test("ignores empty strings", async ({ request }) => {
    const initialResponse = await request.put("/api/admin/settings", {
      data: { pageTitle: "Original Title", loginButtonText: "Original Login" }
    });
    expect(initialResponse.status()).toBe(200);

    const response = await request.put("/api/admin/settings", {
      data: { pageTitle: "", loginButtonText: "New Login" }
    });
    expect(response.status()).toBe(200);
    const updated = (await response.json()) as SiteSettings;
    expect(updated.pageTitle).toBe("Original Title");
    expect(updated.loginButtonText).toBe("New Login");

    const whitespaceResponse = await request.put("/api/admin/settings", {
      data: { pageTitle: "   ", loginButtonText: "Another Login" }
    });
    expect(whitespaceResponse.status()).toBe(200);
    const whitespaceUpdated = (await whitespaceResponse.json()) as SiteSettings;
    expect(whitespaceUpdated.pageTitle).toBe("Original Title");
    expect(whitespaceUpdated.loginButtonText).toBe("Another Login");
  });

  test("rejects an empty body with 400", async ({ request }) => {
    const response = await request.put("/api/admin/settings", { data: {} });
    expect(response.status()).toBe(400);
  });
});
