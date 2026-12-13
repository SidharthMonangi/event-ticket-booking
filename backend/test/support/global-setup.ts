import { execSync } from 'node:child_process';
import { config as loadDotenv } from 'dotenv';
import pg from 'pg';
import { requireTestDatabaseUrl } from './test-database-url.js';

/**
 * Runs once before the whole suite: rebuilds the test database from an empty schema and applies
 * every migration. Leftover rows or a half-applied migration from an earlier run can then never
 * affect results, and each run proves the migrations work from scratch.
 */
export default async function setup(): Promise<void> {
  const testEnv = loadDotenv({ path: '.env.test', quiet: true }).parsed ?? {};
  const databaseUrl = requireTestDatabaseUrl(testEnv.DATABASE_URL);

  await recreatePublicSchema(databaseUrl);

  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: databaseUrl, PRISMA_HIDE_UPDATE_MESSAGE: '1' },
  });
}

async function recreatePublicSchema(databaseUrl: string): Promise<void> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  } finally {
    await client.end();
  }
}
