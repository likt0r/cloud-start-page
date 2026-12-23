import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_OIDC_PORT ?? 3101);
const baseURL = `http://127.0.0.1:${port}`;
const oidcIssuer = "http://127.0.0.1:8089/e2e";

// Fixed dummy secrets for the isolated E2E server (not used for real auth).
const E2E_OIDC_SESSION_SECRET = "+12R7OIwPnlNnXXY73OYmnb+CXBsz+FcQgPz01MFheWs18Tg96+UY2oO8kIgyrQZ";
const E2E_OIDC_AUTH_SESSION_SECRET = "IcbZ39zNCmjnCXJxzsEG8nIiN3ZmURddCupm/akJWm9An94SWnV9xXLCw8bph+Tb";
const E2E_OIDC_TOKEN_KEY = "Qi5PPUSx62pPHsbJTYjVB6pHVyG57y2016O5SVV3YEQ=";

export default defineConfig({
  testDir: "e2e-oidc",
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
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ],
  webServer: [
    {
      command: "docker compose -f e2e-oidc/compose.yml run --rm --service-ports mock-oidc",
      url: `${oidcIssuer}/.well-known/openid-configuration`,
      reuseExistingServer: false,
      timeout: 120_000,
      // Playwright kills webServers with SIGKILL by default, which leaves the container running.
      // SIGTERM stops the container on exit, and `run --rm` removes it afterwards.
      gracefulShutdown: { signal: "SIGTERM", timeout: 15_000 }
    },
    {
      command: process.env.E2E_SKIP_BUILD
        ? "node e2e/start-server.mjs"
        : "npm run build && node e2e/start-server.mjs",
      url: `${baseURL}/api/settings`,
      reuseExistingServer: false,
      timeout: 300_000,
      env: {
        PORT: String(port),
        HOST: "127.0.0.1",
        E2E_DATA_DIR: ".data/e2e-oidc",
        NUXT_DB_PATH: ".data/e2e-oidc/db.sqlite",
        NUXT_UPLOAD_DIR: ".data/e2e-oidc/uploads",
        NUXT_ADMIN_GROUP: "cloud-admins",
        NUXT_OIDC_SESSION_SECRET: E2E_OIDC_SESSION_SECRET,
        NUXT_OIDC_AUTH_SESSION_SECRET: E2E_OIDC_AUTH_SESSION_SECRET,
        NUXT_OIDC_TOKEN_KEY: E2E_OIDC_TOKEN_KEY,
        NUXT_OIDC_PROVIDERS_KEYCLOAK_BASE_URL: oidcIssuer,
        NUXT_OIDC_PROVIDERS_KEYCLOAK_AUTHORIZATION_URL: `${oidcIssuer}/authorize`,
        NUXT_OIDC_PROVIDERS_KEYCLOAK_TOKEN_URL: `${oidcIssuer}/token`,
        NUXT_OIDC_PROVIDERS_KEYCLOAK_USER_INFO_URL: `${oidcIssuer}/userinfo`,
        NUXT_OIDC_PROVIDERS_KEYCLOAK_LOGOUT_URL: `${oidcIssuer}/endsession`,
        NUXT_OIDC_PROVIDERS_KEYCLOAK_CLIENT_ID: "cloud-start-page",
        NUXT_OIDC_PROVIDERS_KEYCLOAK_CLIENT_SECRET: "secret",
        NUXT_OIDC_PROVIDERS_KEYCLOAK_REDIRECT_URI: `${baseURL}/auth/keycloak/callback`,
        NUXT_OIDC_PROVIDERS_KEYCLOAK_LOGOUT_REDIRECT_URI: `${baseURL}/`
      }
    }
  ]
});
