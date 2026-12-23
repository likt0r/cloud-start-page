import { eq } from "drizzle-orm";
import { db } from "../../../db/index";
import { groups, serviceAccessGroups } from "../../../db/schema";
import { isSqliteUniqueError } from "../../../utils/db-errors";

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, "id"));
  if (isNaN(id)) throw createError({ statusCode: 400, message: "Invalid id" });

  const { name } = await readBody(event);
  if (!name?.trim()) throw createError({ statusCode: 400, message: "name is required" });

  const existing = await db.select().from(groups).where(eq(groups.id, id)).get();
  if (!existing) throw createError({ statusCode: 404, message: "Not found" });

  const newName = name.trim();
  let updated;
  try {
    [updated] = await db.update(groups).set({ name: newName }).where(eq(groups.id, id)).returning();
  } catch (err) {
    if (isSqliteUniqueError(err)) {
      throw createError({ statusCode: 409, message: "Group already exists" });
    }
    throw err;
  }

  // Cascade: update all service access group assignments that used the old name
  if (existing.name !== newName) {
    await db
      .update(serviceAccessGroups)
      .set({ keycloakGroup: newName })
      .where(eq(serviceAccessGroups.keycloakGroup, existing.name));
  }

  return updated;
});
