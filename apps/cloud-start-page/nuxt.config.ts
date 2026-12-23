// https://nuxt.com/docs/api/configuration/nuxt-config
// get-port-please (Vite HMR) walks all interfaces when HOST is unset; on some machines
// one interface fails the bind check and dev exits with GetPortError. Prefer loopback.
if (process.env.NODE_ENV !== "production" && process.env.HOST == null) {
  process.env.HOST = "127.0.0.1";
}

export default defineNuxtConfig({
  modules: ["@nuxt/eslint", "@nuxt/ui", "nuxt-oidc-auth"],

  runtimeConfig: {
    uploadDir: ".data/uploads",
    adminGroup: "cloud-admins",
    dbPath: ".data/db.sqlite",
    devAuthBypass: false,
    public: {
      devAuthBypass: false
    }
  },

  devtools: {
    enabled: true
  },

  css: ["~/assets/css/main.css"],

  routeRules: {
    "/": { ssr: true },
    // Admin pages are client-only. (`ssr: false` in definePageMeta has no effect.)
    "/admin/**": { ssr: false }
  },

  // nuxt-oidc-auth dist files import from "#imports" (a Nuxt virtual module).
  // Without this, vite-node's SSR module runner cannot resolve "#imports" from
  // the pre-built node_modules files and throws:
  // "File URL path must not include encoded / characters"
  build: {
    transpile: ["nuxt-oidc-auth"]
  },

  oidc: {
    defaultProvider: "keycloak",
    providers: {
      keycloak: {
        baseUrl: process.env.NUXT_OIDC_PROVIDERS_KEYCLOAK_BASE_URL ?? "",
        clientId: "",
        clientSecret: "",
        redirectUri: "",
        logoutRedirectUri: "",
        // Non-empty placeholders so Nuxt runtime env var overrides survive configMerger's defu merge
        authorizationUrl: "https://placeholder/protocol/openid-connect/auth",
        tokenUrl: "https://placeholder/protocol/openid-connect/token",
        userInfoUrl: "https://placeholder/protocol/openid-connect/userinfo",
        logoutUrl: "https://placeholder/protocol/openid-connect/logout",
        userNameClaim: "preferred_username",
        optionalClaims: ["groups"],
        // Preset enables JWKS + exp checks; JWTExpired usually means OS clock ahead of Keycloak.
        // Set NUXT_OIDC_VALIDATE_ACCESS_TOKEN=true after syncing time (timedatectl / NTP) if you want strict verification.
        validateAccessToken: process.env.NUXT_OIDC_VALIDATE_ACCESS_TOKEN === "true"
      }
    },
    session: {
      expirationCheck: true,
      automaticRefresh: true
    },
    middleware: {
      globalMiddlewareEnabled: false
    }
  },

  colorMode: {
    preference: "dark",
    fallback: "dark"
  },

  compatibilityDate: "2025-01-15"
});
