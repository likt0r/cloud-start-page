function isSafeRedirectPath(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/auth/")
  );
}

export default defineNuxtRouteMiddleware(async (to) => {
  if (useRuntimeConfig().public.devAuthBypass) return;

  // OIDC login/callback/logout — never chain another login() here (avoids redirect loops on errors)
  if (to.path.startsWith("/auth/")) {
    return;
  }

  const redirectCookie = useCookie<string | null>("auth-redirect", {
    maxAge: 300,
    path: "/",
    sameSite: "lax"
  });

  const { loggedIn, login, fetch } = useOidcAuth();
  await fetch();

  if (!loggedIn.value) {
    redirectCookie.value = isSafeRedirectPath(to.fullPath) && to.fullPath !== "/" ? to.fullPath : null;
    if (import.meta.client) {
      await nextTick();
    }
    await login("keycloak", { callbackRedirectUrl: to.fullPath });
    return abortNavigation();
  }

  if (redirectCookie.value) {
    const target = redirectCookie.value;
    redirectCookie.value = null;
    if (import.meta.client) {
      await nextTick();
    }
    if (isSafeRedirectPath(target) && target !== to.fullPath) {
      return navigateTo(target);
    }
  }
});
