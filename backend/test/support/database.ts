import { createPrismaClient } from '../../src/shared/database/prisma-client.js';
import { requireTestDatabaseUrl } from './test-database-url.js';

/** One Prisma client per test file, always pointed at the test database. */
export const testPrisma = createPrismaClient(requireTestDatabaseUrl(process.env.DATABASE_URL));

/** Empties every application table so each test starts from a known, empty state. */
export async function resetDatabase(): Promise<void> {
  const tables = await testPrisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;

  const tableList = tables.map(({ tablename }) => `"public"."${tablename}"`).join(', ');
  await testPrisma.$executeRawUnsafe(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`);
}
