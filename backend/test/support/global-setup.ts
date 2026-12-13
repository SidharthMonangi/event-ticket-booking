import { execSync } from 'node:child_process';
import { config as loadDotenv } from 'dotenv';
import { requireTestDatabaseUrl } from './test-database-url.js';

/** Runs once before the whole suite: brings the test database schema up to date. */
export default function setup(): void {
  const testEnv = loadDotenv({ path: '.env.test', quiet: true }).parsed ?? {};
  const databaseUrl = requireTestDatabaseUrl(testEnv.DATABASE_URL);

  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}
