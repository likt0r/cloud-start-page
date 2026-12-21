export interface SessionWithGroups {
  userInfo?: Record<string, unknown>;
  claims?: Record<string, unknown>;
}

export function getUserGroups(session: SessionWithGroups | null | undefined): string[] {
  if (!session) return [];

  for (const raw of [session.userInfo?.groups, session.claims?.groups]) {
    if (Array.isArray(raw)) {
      return raw.filter((group): group is string => typeof group === "string");
    }
  }

  return [];
}

type ServiceOf<C, S> = C extends { services: (infer T)[] } ? T : S;

export function filterCategoriesForGroups<
  C extends { services: S[] },
  S extends { accessGroups: { keycloakGroup: string }[] }
>(
  categories: C[],
  userGroups: string[]
): (Omit<C, "services"> & { services: Omit<ServiceOf<C, S>, "accessGroups">[] })[] {
  return categories
    .map((category) => {
      const services = (category.services as unknown as ServiceOf<C, S>[])
        .filter((service) => {
          if (!service.accessGroups || service.accessGroups.length === 0) return true;
          return service.accessGroups.some((accessGroup) => userGroups.includes(accessGroup.keycloakGroup));
        })
        .map(({ accessGroups: _accessGroups, ...service }) => service);

      return { ...category, services } as Omit<C, "services"> & {
        services: Omit<ServiceOf<C, S>, "accessGroups">[];
      };
    })
    .filter((category) => category.services.length > 0);
}
