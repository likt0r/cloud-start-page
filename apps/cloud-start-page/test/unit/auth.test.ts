import type { H3Event } from "h3";
import { createError } from "h3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertAdmin, assertAuthenticated } from "../../server/utils/auth";
import { getUserSession } from "../../server/utils/oidc-session";

vi.mock("../../server/utils/oidc-session", () => ({
  getUserSession: vi.fn()
}));

const event = {} as H3Event;
const mockedGetUserSession = vi.mocked(getUserSession);

function mockRuntimeConfig(config: { devAuthBypass?: boolean; adminGroup?: string }) {
  vi.stubGlobal("useRuntimeConfig", () => config);
}

describe("auth assertions", () => {
  beforeEach(() => {
    vi.stubGlobal("createError", createError);
    mockRuntimeConfig({ devAuthBypass: false, adminGroup: "admins" });
    mockedGetUserSession.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("dev auth bypass", () => {
    it("allows authenticated access without a session", async () => {
      mockRuntimeConfig({ devAuthBypass: true, adminGroup: "admins" });

      await expect(assertAuthenticated(event)).resolves.toBeUndefined();
    });

    it("allows admin access without a session", async () => {
      mockRuntimeConfig({ devAuthBypass: true, adminGroup: "admins" });

      await expect(assertAdmin(event)).resolves.toBeUndefined();
      expect(mockedGetUserSession).not.toHaveBeenCalled();
    });
  });

  describe("assertAuthenticated", () => {
    it("rejects when there is no session", async () => {
      mockedGetUserSession.mockResolvedValue(undefined);

      await expect(assertAuthenticated(event)).rejects.toMatchObject({ statusCode: 401 });
    });

    it("rejects when the session has neither userName nor userInfo", async () => {
      mockedGetUserSession.mockResolvedValue({ claims: { groups: ["admins"] } } as never);

      await expect(assertAuthenticated(event)).rejects.toMatchObject({ statusCode: 401 });
    });

    it("accepts a session with userName", async () => {
      mockedGetUserSession.mockResolvedValue({ userName: "alice" } as never);

      await expect(assertAuthenticated(event)).resolves.toBeUndefined();
    });

    it("accepts a session with userInfo", async () => {
      mockedGetUserSession.mockResolvedValue({ userInfo: { preferred_username: "alice" } } as never);

      await expect(assertAuthenticated(event)).resolves.toBeUndefined();
    });
  });

  describe("assertAdmin", () => {
    it("rejects when there is no session", async () => {
      mockedGetUserSession.mockResolvedValue(undefined);

      await expect(assertAdmin(event)).rejects.toMatchObject({ statusCode: 401 });
    });

    it("rejects when the session has neither userName nor userInfo", async () => {
      mockedGetUserSession.mockResolvedValue({ claims: { groups: ["admins"] } } as never);

      await expect(assertAdmin(event)).rejects.toMatchObject({ statusCode: 401 });
    });

    it("fails when adminGroup is not configured", async () => {
      mockRuntimeConfig({ devAuthBypass: false, adminGroup: "" });
      mockedGetUserSession.mockResolvedValue({
        userName: "alice",
        userInfo: { groups: ["admins"] }
      } as never);

      await expect(assertAdmin(event)).rejects.toMatchObject({ statusCode: 500 });
    });

    it("forbids users who are not in the admin group", async () => {
      mockedGetUserSession.mockResolvedValue({
        userName: "alice",
        userInfo: { groups: ["users"] }
      } as never);

      await expect(assertAdmin(event)).rejects.toMatchObject({ statusCode: 403 });
    });

    it("allows an admin group found in userInfo", async () => {
      mockedGetUserSession.mockResolvedValue({
        userName: "alice",
        userInfo: { groups: ["admins"] }
      } as never);

      await expect(assertAdmin(event)).resolves.toBeUndefined();
    });

    it("allows an admin group found only in claims", async () => {
      mockedGetUserSession.mockResolvedValue({
        userName: "alice",
        claims: { groups: ["admins"] }
      } as never);

      await expect(assertAdmin(event)).resolves.toBeUndefined();
    });
  });
});
