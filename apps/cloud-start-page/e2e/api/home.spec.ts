import { expect, test } from "../helpers/fixtures";

interface HomeService {
  id: number;
  name: string;
  accessGroups?: unknown;
}

interface HomeCategory {
  id: number;
  title: string;
  services: HomeService[];
}

test.describe("home API", () => {
  test("orders categories and services by sortOrder", async ({ request, seed }) => {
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

    const response = await request.get("/api/home");
    expect(response.status()).toBe(200);
    const categories = (await response.json()) as HomeCategory[];

    expect(categories.map((category) => category.title)).toEqual(["First Category", "Later Category"]);
    expect(categories[0]?.services.map((service) => service.name)).toEqual([
      "First Service",
      "Second Service"
    ]);
  });

  test("filters services for the bypass user's cloud-admins group", async ({ request, seed }) => {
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

    const adminService = await seed.createService({
      categoryId: visibleCategory.id,
      name: "Admin Service",
      url: "https://admin.example.com",
      accessGroups: ["cloud-admins"]
    });
    const mediaService = await seed.createService({
      categoryId: visibleCategory.id,
      name: "Media Service",
      url: "https://media.example.com",
      accessGroups: ["media"]
    });
    const openService = await seed.createService({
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

    const response = await request.get("/api/home");
    expect(response.status()).toBe(200);
    const categories = (await response.json()) as HomeCategory[];

    expect(categories.map((category) => category.title)).toEqual(["Visible Category"]);
    const services = categories[0]?.services ?? [];
    expect(services.map((service) => service.name)).toEqual(["Admin Service", "Open Service"]);
    expect(services.map((service) => service.id)).toEqual([adminService.id, openService.id]);
    expect(services.map((service) => service.id)).not.toContain(mediaService.id);

    for (const category of categories) {
      for (const service of category.services) {
        expect(service).not.toHaveProperty("accessGroups");
      }
    }
  });
});
