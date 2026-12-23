import { request as playwrightRequest, test, type Browser, type Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { apiFetch, loginAs } from "./helpers/auth";

interface Category {
  id: number;
}

async function requestAsAdmin<T = unknown>(
  page: Page,
  method: string,
  url: string,
  body?: unknown,
  expectedStatus = 200
): Promise<T> {
  const result = await apiFetch<T>(page, method, url, body);
  if (result.status !== expectedStatus) {
    throw new Error(
      `${method} ${url} failed: expected ${expectedStatus}, got ${result.status}: ${JSON.stringify(result.body)}`
    );
  }
  return result.body;
}

async function resetData(page: Page): Promise<void> {
  const categories = await requestAsAdmin<Category[]>(page, "GET", "/api/admin/tree");
  for (const category of categories) {
    await requestAsAdmin(page, "DELETE", `/api/admin/categories/${category.id}`, undefined, 204);
  }

  const groups = await requestAsAdmin<Category[]>(page, "GET", "/api/admin/groups");
  for (const group of groups) {
    await requestAsAdmin(page, "DELETE", `/api/admin/groups/${group.id}`, undefined, 204);
  }

  await requestAsAdmin(page, "PUT", "/api/admin/settings", {
    pageTitle: "Cloud Start Page",
    loginButtonText: "Login",
    logoPath: "",
    logoSmallPath: ""
  });
}

async function createCategory(
  page: Page,
  data: { title: string; icon: string; sortOrder: number }
): Promise<Category> {
  return requestAsAdmin<Category>(page, "POST", "/api/admin/categories", data, 201);
}

async function createService(
  page: Page,
  data: {
    categoryId: number;
    name: string;
    url: string;
    sortOrder?: number;
    accessGroups?: string[];
  }
): Promise<void> {
  await requestAsAdmin(page, "POST", "/api/admin/services", data, 201);
}

async function withUserPage(
  browser: Browser,
  username: string,
  groups: string[],
  callback: (page: Page) => Promise<void>
): Promise<void> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await loginAs(page, username, groups);
    await callback(page);
  } finally {
    await context.close();
  }
}

test.beforeEach(async ({ page }) => {
  await loginAs(page, "admin", ["cloud-admins"]);
  await resetData(page);

  const media = await createCategory(page, {
    title: "Medien",
    icon: "i-lucide-film",
    sortOrder: 1
  });
  const intern = await createCategory(page, {
    title: "Intern",
    icon: "i-lucide-lock",
    sortOrder: 2
  });

  await createService(page, {
    categoryId: media.id,
    name: "Jellyfin",
    url: "https://jellyfin.example.com",
    sortOrder: 1,
    accessGroups: ["media"]
  });
  await createService(page, {
    categoryId: media.id,
    name: "Public",
    url: "https://public.example.com",
    sortOrder: 2
  });
  await createService(page, {
    categoryId: intern.id,
    name: "AdminTool",
    url: "https://admin.example.com",
    sortOrder: 1,
    accessGroups: ["cloud-admins"]
  });
});

test("group media sees Medien with Jellyfin and Public but not Intern", async ({ browser }) => {
  await withUserPage(browser, "media-user", ["media"], async (page) => {
    const main = page.getByRole("main");

    await expect(main.getByRole("region", { name: "Medien" })).toBeVisible();
    await expect(main.getByRole("article", { name: "Jellyfin" })).toBeVisible();
    await expect(main.getByRole("article", { name: "Public" })).toBeVisible();
    await expect(main.getByRole("region", { name: "Intern" })).toHaveCount(0);
    await expect(main.getByRole("heading", { name: "Intern" })).toHaveCount(0);
  });
});

test("user without groups sees only Public", async ({ browser }) => {
  await withUserPage(browser, "plain-user", [], async (page) => {
    const main = page.getByRole("main");

    await expect(main.getByRole("article", { name: "Public" })).toBeVisible();
    await expect(main.getByRole("article")).toHaveCount(1);
    await expect(main.getByRole("article", { name: "Jellyfin" })).toHaveCount(0);
    await expect(main.getByRole("article", { name: "AdminTool" })).toHaveCount(0);
    await expect(main.getByRole("region", { name: "Intern" })).toHaveCount(0);
  });
});

test("admin sees Public and AdminTool but not Jellyfin", async ({ browser }) => {
  await withUserPage(browser, "admin", ["cloud-admins"], async (page) => {
    const main = page.getByRole("main");

    await expect(main.getByRole("region", { name: "Medien" })).toBeVisible();
    await expect(main.getByRole("region", { name: "Intern" })).toBeVisible();
    await expect(main.getByRole("article", { name: "Public" })).toBeVisible();
    await expect(main.getByRole("article", { name: "AdminTool" })).toBeVisible();
    await expect(main.getByRole("article", { name: "Jellyfin" })).toHaveCount(0);
  });
});

test("only admin sees Services and Settings in the header", async ({ browser }) => {
  await withUserPage(browser, "admin", ["cloud-admins"], async (page) => {
    const banner = page.getByRole("banner");
    const nav = banner.getByRole("navigation").filter({ visible: true });

    await expect(nav.getByRole("link", { name: "Services" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Settings" })).toBeVisible();
  });

  await withUserPage(browser, "media-user", ["media"], async (page) => {
    const banner = page.getByRole("banner");

    await expect(banner).toBeVisible();
    await expect(banner.getByRole("link", { name: "Services" })).toHaveCount(0);
    await expect(banner.getByRole("link", { name: "Settings" })).toHaveCount(0);
  });
});

test("media user gets 403 on admin API and /api/me reports non-admin groups", async ({ browser }) => {
  await withUserPage(browser, "media-user", ["media"], async (page) => {
    const createResponse = await apiFetch(page, "POST", "/api/admin/categories", {
      title: "Forbidden",
      icon: "i-lucide-x"
    });
    expect(createResponse.status).toBe(403);

    const me = await apiFetch<{ isAdmin: boolean; groups: string[] }>(page, "GET", "/api/me");
    expect(me.status).toBe(200);
    expect(me.body.isAdmin).toBe(false);
    expect(me.body.groups).toEqual(["media"]);
  });
});

test("unauthenticated API requests return 401", async () => {
  const baseURL = test.info().project.use.baseURL ?? "http://127.0.0.1:3101";
  const requestContext = await playwrightRequest.newContext({ baseURL });

  try {
    for (const path of ["/api/home", "/api/me", "/api/admin/tree"]) {
      const response = await requestContext.get(path);
      expect(response.status(), path).toBe(401);
    }
  } finally {
    await requestContext.dispose();
  }
});

test("non-admin opening /admin is redirected to /", async ({ browser }) => {
  const baseURL = test.info().project.use.baseURL ?? "http://127.0.0.1:3101";
  const rootURL = new URL("/", baseURL).toString();

  await withUserPage(browser, "media-user", ["media"], async (page) => {
    for (const path of ["/admin", "/admin/settings", "/admin/user"]) {
      await page.goto(path);
      await expect(page).toHaveURL(rootURL);
    }
  });
});
