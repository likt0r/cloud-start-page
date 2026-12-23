import { describe, expect, it } from "vitest";
import { isSqliteUniqueError } from "../../server/utils/db-errors";

describe("isSqliteUniqueError", () => {
  it("returns true for direct SQLITE_CONSTRAINT_UNIQUE errors", () => {
    expect(isSqliteUniqueError({ code: "SQLITE_CONSTRAINT_UNIQUE" })).toBe(true);
  });

  it("returns true when SQLITE_CONSTRAINT_UNIQUE is wrapped in cause", () => {
    expect(isSqliteUniqueError({ cause: { code: "SQLITE_CONSTRAINT_UNIQUE" } })).toBe(true);
  });

  it("returns false for other errors and non-objects", () => {
    expect(isSqliteUniqueError({ code: "SQLITE_BUSY" })).toBe(false);
    expect(isSqliteUniqueError({ cause: { code: "OTHER" } })).toBe(false);
    expect(isSqliteUniqueError(new Error("boom"))).toBe(false);
    expect(isSqliteUniqueError(null)).toBe(false);
    expect(isSqliteUniqueError("SQLITE_CONSTRAINT_UNIQUE")).toBe(false);
  });
});
