import { expect, test } from "../helpers/fixtures";

interface GroupRow {
  id: number;
  name: string;
}

test.describe("admin groups API", () => {
  test("creates, updates and deletes a group", async ({ request, seed }) => {
    const created = await seed.createGroup({ name: "media" });
    expect(created).toMatchObject({ name: "media" });
    expect(created.id).toBeGreaterThan(0);

    const updateResponse = await request.put(`/api/admin/groups/${created.id}`, {
      data: { name: "media-updated" }
    });
    expect(updateResponse.status()).toBe(200);
    const updated = await updateResponse.json();
    expect(updated).toMatchObject({ id: created.id, name: "media-updated" });

    const deleteResponse = await request.delete(`/api/admin/groups/${created.id}`);
    expect(deleteResponse.status()).toBe(204);

    const listResponse = await request.get("/api/admin/groups");
    expect(listResponse.status()).toBe(200);
    const groups = (await listResponse.json()) as GroupRow[];
    expect(groups.find((group) => group.id === created.id)).toBeUndefined();
  });

  test("rejects missing names with 400", async ({ request, seed }) => {
    const createResponse = await request.post("/api/admin/groups", { data: {} });
    expect(createResponse.status()).toBe(400);

    const blankCreateResponse = await request.post("/api/admin/groups", { data: { name: "   " } });
    expect(blankCreateResponse.status()).toBe(400);

    const group = await seed.createGroup({ name: "media" });
    const updateResponse = await request.put(`/api/admin/groups/${group.id}`, { data: {} });
    expect(updateResponse.status()).toBe(400);
  });

  test("rejects a non-numeric id with 400", async ({ request }) => {
    const updateResponse = await request.put("/api/admin/groups/abc", {
      data: { name: "media" }
    });
    expect(updateResponse.status()).toBe(400);

    const deleteResponse = await request.delete("/api/admin/groups/abc");
    expect(deleteResponse.status()).toBe(400);
  });

  test("returns 404 for unknown ids on update and delete", async ({ request }) => {
    const updateResponse = await request.put("/api/admin/groups/999999", {
      data: { name: "missing" }
    });
    expect(updateResponse.status()).toBe(404);

    const deleteResponse = await request.delete("/api/admin/groups/999999");
    expect(deleteResponse.status()).toBe(404);
  });

  test("lists groups sorted by name", async ({ request, seed }) => {
    await seed.createGroup({ name: "zeta" });
    await seed.createGroup({ name: "alpha" });
    await seed.createGroup({ name: "mike" });

    const response = await request.get("/api/admin/groups");
    expect(response.status()).toBe(200);
    const groups = (await response.json()) as GroupRow[];
    expect(groups.map((group) => group.name)).toEqual(["alpha", "mike", "zeta"]);
  });

  test("rejects duplicate group names with 409", async ({ request, seed }) => {
    const media = await seed.createGroup({ name: "media" });
    const other = await seed.createGroup({ name: "other" });

    const createResponse = await request.post("/api/admin/groups", { data: { name: "media" } });
    expect(createResponse.status()).toBe(409);
    expect(await createResponse.json()).toMatchObject({
      message: expect.stringMatching(/already exists/i)
    });

    const renameConflictResponse = await request.put(`/api/admin/groups/${other.id}`, {
      data: { name: "media" }
    });
    expect(renameConflictResponse.status()).toBe(409);
    expect(await renameConflictResponse.json()).toMatchObject({
      message: expect.stringMatching(/already exists/i)
    });

    const selfRenameResponse = await request.put(`/api/admin/groups/${media.id}`, {
      data: { name: "media" }
    });
    expect(selfRenameResponse.status()).toBe(200);
    expect(await selfRenameResponse.json()).toMatchObject({ id: media.id, name: "media" });
  });
});
