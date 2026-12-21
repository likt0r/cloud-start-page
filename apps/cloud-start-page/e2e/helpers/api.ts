import type { APIRequestContext, APIResponse } from "@playwright/test";

export interface CategoryInput {
  title: string;
  icon: string;
  sortOrder?: number;
}

export interface Category {
  id: number;
  title: string;
  icon: string;
  sortOrder: number;
}

export interface CompanionAppInput {
  serviceId: number;
  name: string;
  platform?: string | null;
  storeUrl?: string | null;
  icon?: string | null;
}

export interface CompanionApp extends CompanionAppInput {
  id: number;
}

export interface CompanionAppSeedInput {
  name: string;
  platform?: string | null;
  storeUrl?: string | null;
  icon?: string | null;
}

export interface ServiceInput {
  categoryId: number;
  name: string;
  url: string;
  description?: string | null;
  imagePath?: string | null;
  sortOrder?: number;
  accessGroups?: string[];
  companionApps?: CompanionAppSeedInput[];
}

export interface Service {
  id: number;
  categoryId: number;
  name: string;
  url: string;
  description: string | null;
  imagePath: string | null;
  sortOrder: number;
  createdAt: string;
  accessGroups: { serviceId: number; keycloakGroup: string }[];
  companionApps: CompanionApp[];
}

export interface GroupInput {
  name: string;
}

export interface Group {
  id: number;
  name: string;
}

export interface UploadImageInput {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

export interface UploadImageResult {
  path: string;
}

// 1x1 transparent PNG.
const PNG_1X1_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";

export const PNG_1x1 = Buffer.from(PNG_1X1_BASE64, "base64");

async function ensureStatus(response: APIResponse, expected: number, label: string): Promise<void> {
  if (response.status() === expected) return;

  const body = await response.text();
  throw new Error(`${label} failed: expected status ${expected}, got ${response.status()}: ${body}`);
}

export async function createCategory(request: APIRequestContext, data: CategoryInput): Promise<Category> {
  const response = await request.post("/api/admin/categories", { data });
  await ensureStatus(response, 201, "POST /api/admin/categories");
  return (await response.json()) as Category;
}

export async function createService(request: APIRequestContext, data: ServiceInput): Promise<Service> {
  const response = await request.post("/api/admin/services", { data });
  await ensureStatus(response, 201, "POST /api/admin/services");
  return (await response.json()) as Service;
}

export async function createCompanionApp(
  request: APIRequestContext,
  data: CompanionAppInput
): Promise<CompanionApp> {
  const response = await request.post("/api/admin/companion-apps", { data });
  await ensureStatus(response, 201, "POST /api/admin/companion-apps");
  return (await response.json()) as CompanionApp;
}

export async function createGroup(request: APIRequestContext, data: GroupInput): Promise<Group> {
  const response = await request.post("/api/admin/groups", { data });
  await ensureStatus(response, 201, "POST /api/admin/groups");
  return (await response.json()) as Group;
}

export async function uploadImage(
  request: APIRequestContext,
  { name, mimeType, buffer }: UploadImageInput
): Promise<UploadImageResult> {
  const response = await request.post("/api/admin/upload", {
    multipart: {
      file: { name, mimeType, buffer }
    }
  });
  await ensureStatus(response, 200, "POST /api/admin/upload");
  return (await response.json()) as UploadImageResult;
}

export async function resetData(request: APIRequestContext): Promise<void> {
  const treeResponse = await request.get("/api/admin/tree");
  await ensureStatus(treeResponse, 200, "GET /api/admin/tree");
  const categories = (await treeResponse.json()) as { id: number }[];

  for (const category of categories) {
    const deleteResponse = await request.delete(`/api/admin/categories/${category.id}`);
    await ensureStatus(deleteResponse, 204, `DELETE /api/admin/categories/${category.id}`);
  }

  const groupsResponse = await request.get("/api/admin/groups");
  await ensureStatus(groupsResponse, 200, "GET /api/admin/groups");
  const groups = (await groupsResponse.json()) as { id: number }[];

  for (const group of groups) {
    const deleteResponse = await request.delete(`/api/admin/groups/${group.id}`);
    await ensureStatus(deleteResponse, 204, `DELETE /api/admin/groups/${group.id}`);
  }

  const settingsResponse = await request.put("/api/admin/settings", {
    data: {
      pageTitle: "Cloud Start Page",
      loginButtonText: "Login",
      logoPath: "",
      logoSmallPath: ""
    }
  });
  await ensureStatus(settingsResponse, 200, "PUT /api/admin/settings");
}
