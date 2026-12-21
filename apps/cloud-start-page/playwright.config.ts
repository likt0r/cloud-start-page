import { defineConfig, devices } from "@playwright/test";

const externalBaseURL = process.env.E2E_BASE_URL;
const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = externalBaseURL ?? `http://127.0.0.1:${port}`;

// Fixed dummy secrets for the isolated E2E server (not used for real auth).
const E2E_OIDC_SESSION_SECRET = "+12R7OIwPnlNnXXY73OYmnb+CXBsz+FcQgPz01MFheWs18Tg96+UY2oO8kIgyrQZ";
const E2E_OIDC_AUTH_SESSION_SECRET = "IcbZ39zNCmjnCXJxzsEG8nIiN3ZmURddCupm/akJWm9An94SWnV9xXLCw8bph+Tb";
const E2E_OIDC_TOKEN_KEY = "Qi5PPUSx62pPHsbJTYjVB6pHVyG57y2016O5SVV3YEQ=";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure"
  },
  projects: [
    {
      name: "api",
      testMatch: /api\/.*\.spec\.ts/
    },
    {
      name: "chromium",
      testMatch: /ui\/.*\.spec\.ts/,
      testIgnore: /\.mobile\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] }
    },
    {
      name: "mobile",
      testMatch: /ui\/.*\.mobile\.spec\.ts/,
      use: { ...devices["Pixel 7"] }
    }
  ],
  webServer: externalBaseURL
    ? undefined
    : {
        command: process.env.E2E_SKIP_BUILD
          ? "node e2e/start-server.mjs"
          : "npm run build && node e2e/start-server.mjs",
        url: `${baseURL}/api/settings`,
        reuseExistingServer: false,
        timeout: 300_000,
        env: {
          PORT: String(port),
          HOST: "127.0.0.1",
          NUXT_DB_PATH: ".data/e2e/db.sqlite",
          NUXT_UPLOAD_DIR: ".data/e2e/uploads",
          NUXT_DEV_AUTH_BYPASS: "true",
          NUXT_PUBLIC_DEV_AUTH_BYPASS: "true",
          NUXT_ADMIN_GROUP: "cloud-admins",
          NUXT_OIDC_SESSION_SECRET: E2E_OIDC_SESSION_SECRET,
          NUXT_OIDC_AUTH_SESSION_SECRET: E2E_OIDC_AUTH_SESSION_SECRET,
          NUXT_OIDC_TOKEN_KEY: E2E_OIDC_TOKEN_KEY
        }
      }
});
