import { db } from "../../../db/index";
import { groups } from "../../../db/schema";
import { isSqliteUniqueError } from "../../../utils/db-errors";

export default defineEventHandler(async (event) => {
  const { name } = await readBody(event);
  if (!name?.trim()) throw createError({ statusCode: 400, message: "name is required" });

  try {
    const [created] = await db.insert(groups).values({ name: name.trim() }).returning();
    setResponseStatus(event, 201);
    return created;
  } catch (err) {
    if (isSqliteUniqueError(err)) {
      throw createError({ statusCode: 409, message: "Group already exists" });
    }
    throw err;
  }
});
