const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Our id columns are Postgres uuids, which reject any other string with an error. Repositories
 * check ids with this first, so a malformed id simply names no row (a 404, not a 500).
 */
export function isUuid(id: string): boolean {
  return UUID.test(id);
}
