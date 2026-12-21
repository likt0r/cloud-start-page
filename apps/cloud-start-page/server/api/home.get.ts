import { asc } from "drizzle-orm";
import { db } from "../db/index";
import { categories } from "../db/schema";
import { filterCategoriesForGroups, getUserGroups } from "../utils/groups";
import { getUserSession } from "../utils/oidc-session";

export default defineEventHandler(async (event) => {
  await assertAuthenticated(event);

  const config = useRuntimeConfig(event);
  let userGroups: string[] = [];
  if (config.devAuthBypass) {
    userGroups = [config.adminGroup].filter(Boolean);
  } else {
    const session = await getUserSession(event);
    userGroups = getUserGroups(session);
  }

  const allCategories = await db.query.categories.findMany({
    orderBy: [asc(categories.sortOrder)],
    with: {
      services: {
        orderBy: (s, { asc: a }) => [a(s.sortOrder)],
        with: { accessGroups: true, companionApps: true }
      }
    }
  });

  return filterCategoriesForGroups(allCategories, userGroups);
});
