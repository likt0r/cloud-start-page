/** Checks whether an error (or its Drizzle-wrapped `cause`) is a SQLite unique constraint failure. */
export function isSqliteUniqueError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: unknown; cause?: unknown };
  if (record.code === "SQLITE_CONSTRAINT_UNIQUE") return true;
  if (record.cause && typeof record.cause === "object") {
    return (record.cause as { code?: unknown }).code === "SQLITE_CONSTRAINT_UNIQUE";
  }
  return false;
}
