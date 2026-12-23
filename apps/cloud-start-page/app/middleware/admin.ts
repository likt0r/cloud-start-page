export default defineNuxtRouteMiddleware(async () => {
  if (useRuntimeConfig().public.devAuthBypass) return;

  const { loggedIn } = useAuth();
  if (!loggedIn.value) {
    return abortNavigation();
  }

  const requestFetch = useRequestFetch();
  const me = await requestFetch<{ isAdmin: boolean }>("/api/me").catch(() => null);
  if (!me?.isAdmin) {
    return navigateTo("/");
  }
});
