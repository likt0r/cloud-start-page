import { afterEach, describe, expect, it } from "vitest";
import { createDatabase } from "../../server/db/client";

describe("createDatabase", () => {
  let sqlite: ReturnType<typeof createDatabase> | undefined;

  afterEach(() => {
    sqlite?.close();
    sqlite = undefined;
  });

  it("enables foreign keys for in-memory databases", () => {
    sqlite = createDatabase(":memory:");
    expect(sqlite.pragma("foreign_keys", { simple: true })).toBe(1);
  });
});
