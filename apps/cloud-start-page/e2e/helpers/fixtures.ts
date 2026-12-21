import { test as base, expect } from "@playwright/test";
import {
  createCategory,
  createCompanionApp,
  createGroup,
  createService,
  resetData,
  uploadImage,
  type Category,
  type CategoryInput,
  type CompanionApp,
  type CompanionAppInput,
  type Group,
  type GroupInput,
  type Service,
  type ServiceInput,
  type UploadImageInput,
  type UploadImageResult
} from "./api";

export interface Seed {
  createCategory: (data: CategoryInput) => Promise<Category>;
  createService: (data: ServiceInput) => Promise<Service>;
  createCompanionApp: (data: CompanionAppInput) => Promise<CompanionApp>;
  createGroup: (data: GroupInput) => Promise<Group>;
  uploadImage: (data: UploadImageInput) => Promise<UploadImageResult>;
  resetData: () => Promise<void>;
}

interface Fixtures {
  _autoReset: boolean;
  seed: Seed;
}

export const test = base.extend<Fixtures>({
  _autoReset: [
    async ({ request }, use) => {
      await resetData(request);
      await use(true);
    },
    { auto: true }
  ],
  seed: async ({ request }, use) => {
    await use({
      createCategory: (data) => createCategory(request, data),
      createService: (data) => createService(request, data),
      createCompanionApp: (data) => createCompanionApp(request, data),
      createGroup: (data) => createGroup(request, data),
      uploadImage: (data) => uploadImage(request, data),
      resetData: () => resetData(request)
    });
  }
});

export { expect };
