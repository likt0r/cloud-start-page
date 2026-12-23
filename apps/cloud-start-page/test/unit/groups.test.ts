import { describe, expect, it } from "vitest";
import { filterCategoriesForGroups, getUserGroups } from "../../server/utils/groups";

describe("getUserGroups", () => {
  it("returns [] for null or undefined sessions", () => {
    expect(getUserGroups(null)).toEqual([]);
    expect(getUserGroups(undefined)).toEqual([]);
  });

  it("prefers userInfo.groups over claims.groups", () => {
    expect(
      getUserGroups({
        userInfo: { groups: ["userinfo-group"] },
        claims: { groups: ["claims-group"] }
      })
    ).toEqual(["userinfo-group"]);
  });

  it("falls back to claims.groups", () => {
    expect(getUserGroups({ claims: { groups: ["claims-group"] } })).toEqual(["claims-group"]);
    expect(getUserGroups({ userInfo: {}, claims: { groups: ["claims-group"] } })).toEqual(["claims-group"]);
  });

  it("returns [] when groups is a string instead of an array", () => {
    expect(getUserGroups({ userInfo: { groups: "admins" } })).toEqual([]);
    expect(getUserGroups({ claims: { groups: "admins" } })).toEqual([]);
  });

  it("keeps only string entries from mixed arrays", () => {
    expect(
      getUserGroups({
        userInfo: { groups: ["admins", 42, null, undefined, { name: "x" }, "users"] }
      })
    ).toEqual(["admins", "users"]);
  });
});

type TestService = {
  id: number;
  accessGroups: { keycloakGroup: string }[];
};

describe("filterCategoriesForGroups", () => {
  const openService: TestService = { id: 1, accessGroups: [] };
  const adminService: TestService = { id: 2, accessGroups: [{ keycloakGroup: "admins" }] };
  const multiService: TestService = {
    id: 3,
    accessGroups: [{ keycloakGroup: "admins" }, { keycloakGroup: "users" }]
  };

  it("shows services without accessGroups", () => {
    const categories = [{ id: 1, name: "Public", services: [openService] }];

    const result = filterCategoriesForGroups(categories, []);

    expect(result).toHaveLength(1);
    expect(result[0].services).toHaveLength(1);
    expect(result[0].services[0]).toEqual({ id: 1 });
  });

  it("shows a service when at least one group matches", () => {
    const categories = [{ id: 1, name: "Mixed", services: [openService, adminService, multiService] }];

    const result = filterCategoriesForGroups(categories, ["users"]);

    expect(result[0].services.map((service) => service.id)).toEqual([1, 3]);
  });

  it("hides services when no group matches", () => {
    const categories = [{ id: 1, name: "Admin", services: [adminService] }];

    expect(filterCategoriesForGroups(categories, ["users"])).toEqual([]);
    expect(filterCategoriesForGroups(categories, [])).toEqual([]);
  });

  it("removes accessGroups from returned services", () => {
    const categories = [{ id: 1, name: "Admin", services: [adminService] }];

    const result = filterCategoriesForGroups(categories, ["admins"]);

    expect(result[0].services[0]).toEqual({ id: 2 });
    expect(result[0].services[0]).not.toHaveProperty("accessGroups");
  });

  it("drops categories without visible services", () => {
    const categories = [
      { id: 1, name: "Hidden", services: [adminService] },
      { id: 2, name: "Visible", services: [openService] }
    ];

    const result = filterCategoriesForGroups(categories, []);

    expect(result.map((category) => category.id)).toEqual([2]);
  });
});
