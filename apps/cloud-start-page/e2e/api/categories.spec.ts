import { expect, test } from "../helpers/fixtures";

interface CategoryTreeRow {
  id: number;
  title: string;
  services: { id: number; name: string }[];
}

test.describe("admin categories API", () => {
  test("creates, updates and deletes a category", async ({ request, seed }) => {
    const created = await seed.createCategory({ title: "Media", icon: "i-lucide-film", sortOrder: 1 });

    expect(created).toMatchObject({
      title: "Media",
      icon: "i-lucide-film",
      sortOrder: 1
    });
    expect(created.id).toBeGreaterThan(0);

    const updateResponse = await request.put(`/api/admin/categories/${created.id}`, {
      data: { title: "Media Updated", sortOrder: 2 }
    });
    expect(updateResponse.status()).toBe(200);
    const updated = await updateResponse.json();
    expect(updated).toMatchObject({
      id: created.id,
      title: "Media Updated",
      icon: "i-lucide-film",
      sortOrder: 2
    });

    const deleteResponse = await request.delete(`/api/admin/categories/${created.id}`);
    expect(deleteResponse.status()).toBe(204);

    const treeResponse = await request.get("/api/admin/tree");
    expect(treeResponse.status()).toBe(200);
    const tree = (await treeResponse.json()) as CategoryTreeRow[];
    expect(tree.find((category) => category.id === created.id)).toBeUndefined();
  });

  test("rejects missing required fields with 400", async ({ request }) => {
    const missingTitle = await request.post("/api/admin/categories", {
      data: { icon: "i-lucide-film" }
    });
    expect(missingTitle.status()).toBe(400);

    const missingIcon = await request.post("/api/admin/categories", {
      data: { title: "Media" }
    });
    expect(missingIcon.status()).toBe(400);
  });

  test("rejects a non-numeric id with 400", async ({ request }) => {
    const updateResponse = await request.put("/api/admin/categories/abc", {
      data: { title: "Media" }
    });
    expect(updateResponse.status()).toBe(400);

    const deleteResponse = await request.delete("/api/admin/categories/abc");
    expect(deleteResponse.status()).toBe(400);
  });

  test("returns 404 for unknown ids on update and delete", async ({ request }) => {
    const updateResponse = await request.put("/api/admin/categories/999999", {
      data: { title: "Missing" }
    });
    expect(updateResponse.status()).toBe(404);

    const deleteResponse = await request.delete("/api/admin/categories/999999");
    expect(deleteResponse.status()).toBe(404);
  });
});
