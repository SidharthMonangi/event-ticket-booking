/**
 * Returns DATABASE_URL only if it points at the dedicated test database.
 * Integration tests truncate tables, so running them against any other database must be impossible.
 */
export function requireTestDatabaseUrl(url: string | undefined): string {
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error(`Refusing to run integration tests: DATABASE_URL is not a *_test database (${url ?? 'unset'})`);
  }
  return url;
}
