import { expect, test } from "../helpers/fixtures";

test.describe("admin companion apps API", () => {
  test("creates, updates and deletes a companion app", async ({ request, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });

    const created = await seed.createCompanionApp({
      serviceId: service.id,
      name: "Jellyfin Android",
      platform: "android",
      storeUrl: "https://play.google.com/store/apps/details?id=org.jellyfin.mobile",
      icon: "i-simple-icons-android"
    });
    expect(created).toMatchObject({
      serviceId: service.id,
      name: "Jellyfin Android",
      platform: "android",
      storeUrl: "https://play.google.com/store/apps/details?id=org.jellyfin.mobile",
      icon: "i-simple-icons-android"
    });

    const updateResponse = await request.put(`/api/admin/companion-apps/${created.id}`, {
      data: { name: "Jellyfin iOS", platform: "ios" }
    });
    expect(updateResponse.status()).toBe(200);
    const updated = await updateResponse.json();
    expect(updated).toMatchObject({
      id: created.id,
      serviceId: service.id,
      name: "Jellyfin iOS",
      platform: "ios",
      storeUrl: "https://play.google.com/store/apps/details?id=org.jellyfin.mobile"
    });

    const deleteResponse = await request.delete(`/api/admin/companion-apps/${created.id}`);
    expect(deleteResponse.status()).toBe(204);

    const getResponse = await request.get(`/api/companion-apps/${created.id}`);
    expect(getResponse.status()).toBe(404);
  });

  test("rejects missing required fields with 400", async ({ request }) => {
    const missingService = await request.post("/api/admin/companion-apps", {
      data: { name: "No Service" }
    });
    expect(missingService.status()).toBe(400);

    const missingName = await request.post("/api/admin/companion-apps", {
      data: { serviceId: 1 }
    });
    expect(missingName.status()).toBe(400);
  });

  test("rejects a non-numeric id with 400", async ({ request }) => {
    const updateResponse = await request.put("/api/admin/companion-apps/abc", {
      data: { name: "Renamed" }
    });
    expect(updateResponse.status()).toBe(400);

    const deleteResponse = await request.delete("/api/admin/companion-apps/abc");
    expect(deleteResponse.status()).toBe(400);
  });

  test("returns 404 for unknown ids on update and delete", async ({ request }) => {
    const updateResponse = await request.put("/api/admin/companion-apps/999999", {
      data: { name: "Missing" }
    });
    expect(updateResponse.status()).toBe(404);

    const deleteResponse = await request.delete("/api/admin/companion-apps/999999");
    expect(deleteResponse.status()).toBe(404);
  });

  test("returns 404 when the service does not exist", async ({ request }) => {
    const response = await request.post("/api/admin/companion-apps", {
      data: { serviceId: 999999, name: "Orphan" }
    });
    expect(response.status()).toBe(404);
  });
});
