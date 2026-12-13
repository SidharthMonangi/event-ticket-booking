import { config as loadDotenv } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Tests always run against the separate test database defined in .env.test.
const testEnv = loadDotenv({ path: '.env.test', quiet: true }).parsed ?? {};

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    env: testEnv,
    globalSetup: ['test/support/global-setup.ts'],
    // Integration tests share one database and truncate it, so test files run one at a time.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/generated/**', 'src/server.ts'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
