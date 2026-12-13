import type { Express } from 'express';
import { createApp, type AppDependencies } from '../../src/app.js';
import { AuthService } from '../../src/auth/auth-service.js';
import { BcryptPasswordHasher } from '../../src/auth/bcrypt-password-hasher.js';
import { PrismaUserRepository } from '../../src/auth/prisma-user-repository.js';
import { testPrisma } from './database.js';

/** Lowest bcrypt cost: real hashing, but fast enough for a test suite. */
const TEST_BCRYPT_COST = 4;

/** Single place where tests assemble the app with real adapters against the test database. */
export function buildTestApp(overrides: Partial<AppDependencies> = {}): Express {
  const defaults: AppDependencies = {
    corsOrigin: 'http://localhost:5173',
    authService: new AuthService(
      new PrismaUserRepository(testPrisma),
      new BcryptPasswordHasher(TEST_BCRYPT_COST),
    ),
  };
  return createApp({ ...defaults, ...overrides });
}
