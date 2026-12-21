import { PNG_1x1 } from "../helpers/api";
import { expect, test } from "../helpers/fixtures";

interface AdminTree {
  id: number;
  services: { id: number; name: string }[];
}

test.describe("admin services API", () => {
  test("creates, updates and deletes a service", async ({ request, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const image = await seed.uploadImage({
      name: "jellyfin.png",
      mimeType: "image/png",
      buffer: PNG_1x1
    });

    const created = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      description: "Movies and shows",
      imagePath: image.path,
      sortOrder: 1,
      accessGroups: ["media"]
    });

    expect(created).toMatchObject({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      description: "Movies and shows",
      imagePath: image.path,
      sortOrder: 1
    });
    expect(created.accessGroups.map((group) => group.keycloakGroup)).toEqual(["media"]);

    const updateResponse = await request.put(`/api/admin/services/${created.id}`, {
      data: { name: "Jellyfin Updated", url: "https://jellyfin.example.com/new", sortOrder: 3 }
    });
    expect(updateResponse.status()).toBe(200);
    const updated = await updateResponse.json();
    expect(updated).toMatchObject({
      id: created.id,
      categoryId: category.id,
      name: "Jellyfin Updated",
      url: "https://jellyfin.example.com/new",
      description: "Movies and shows",
      sortOrder: 3
    });

    const deleteResponse = await request.delete(`/api/admin/services/${created.id}`);
    expect(deleteResponse.status()).toBe(204);

    const treeResponse = await request.get("/api/admin/tree");
    expect(treeResponse.status()).toBe(200);
    const tree = (await treeResponse.json()) as AdminTree[];
    const serviceIds = tree.flatMap((row) => row.services.map((service) => service.id));
    expect(serviceIds).not.toContain(created.id);
  });

  test("rejects missing required fields with 400", async ({ request }) => {
    const withoutCategory = await request.post("/api/admin/services", {
      data: { name: "No Category", url: "https://example.com" }
    });
    expect(withoutCategory.status()).toBe(400);

    const withoutName = await request.post("/api/admin/services", {
      data: { categoryId: 1, url: "https://example.com" }
    });
    expect(withoutName.status()).toBe(400);

    const withoutUrl = await request.post("/api/admin/services", {
      data: { categoryId: 1, name: "No URL" }
    });
    expect(withoutUrl.status()).toBe(400);
  });

  test("rejects a non-numeric id with 400", async ({ request }) => {
    const updateResponse = await request.put("/api/admin/services/abc", {
      data: { name: "Renamed" }
    });
    expect(updateResponse.status()).toBe(400);

    const deleteResponse = await request.delete("/api/admin/services/abc");
    expect(deleteResponse.status()).toBe(400);
  });

  test("returns 404 for unknown ids on update and delete", async ({ request }) => {
    const updateResponse = await request.put("/api/admin/services/999999", {
      data: { name: "Missing" }
    });
    expect(updateResponse.status()).toBe(404);

    const deleteResponse = await request.delete("/api/admin/services/999999");
    expect(deleteResponse.status()).toBe(404);
  });

  test("replaces accessGroups on PUT", async ({ request, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      accessGroups: ["media", "family"]
    });

    const response = await request.put(`/api/admin/services/${service.id}`, {
      data: { accessGroups: ["cloud-admins"] }
    });
    expect(response.status()).toBe(200);
    const updated = await response.json();
    expect(updated.accessGroups.map((group: { keycloakGroup: string }) => group.keycloakGroup)).toEqual([
      "cloud-admins"
    ]);
  });

  test("keeps accessGroups unchanged when PUT omits them", async ({ request, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      accessGroups: ["media"]
    });

    const response = await request.put(`/api/admin/services/${service.id}`, {
      data: { name: "Jellyfin Renamed" }
    });
    expect(response.status()).toBe(200);
    const updated = await response.json();
    expect(updated.name).toBe("Jellyfin Renamed");
    expect(updated.accessGroups.map((group: { keycloakGroup: string }) => group.keycloakGroup)).toEqual([
      "media"
    ]);
  });

  test("keeps fields unchanged when PUT omits them", async ({ request, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com",
      description: "Movies and shows",
      imagePath: "/uploads/jellyfin.png",
      sortOrder: 5,
      accessGroups: ["media"]
    });

    const response = await request.put(`/api/admin/services/${service.id}`, {
      data: { name: "Jellyfin Renamed" }
    });
    expect(response.status()).toBe(200);
    const updated = await response.json();
    expect(updated).toMatchObject({
      id: service.id,
      categoryId: category.id,
      name: "Jellyfin Renamed",
      url: "https://jellyfin.example.com",
      description: "Movies and shows",
      imagePath: "/uploads/jellyfin.png",
      sortOrder: 5
    });
  });

  test("deleting a category cascades to its services and companion apps", async ({ request, seed }) => {
    const category = await seed.createCategory({ title: "Media", icon: "i-lucide-film" });
    const service = await seed.createService({
      categoryId: category.id,
      name: "Jellyfin",
      url: "https://jellyfin.example.com"
    });
    const app = await seed.createCompanionApp({
      serviceId: service.id,
      name: "Jellyfin Android",
      platform: "android",
      storeUrl: "https://play.google.com/store/apps/details?id=org.jellyfin.mobile"
    });

    const deleteResponse = await request.delete(`/api/admin/categories/${category.id}`);
    expect(deleteResponse.status()).toBe(204);

    const treeResponse = await request.get("/api/admin/tree");
    expect(treeResponse.status()).toBe(200);
    const tree = (await treeResponse.json()) as AdminTree[];
    expect(tree.find((row) => row.id === category.id)).toBeUndefined();
    const serviceIds = tree.flatMap((row) => row.services.map((entry) => entry.id));
    expect(serviceIds).not.toContain(service.id);

    const appResponse = await request.get(`/api/companion-apps/${app.id}`);
    expect(appResponse.status()).toBe(404);
  });
});
