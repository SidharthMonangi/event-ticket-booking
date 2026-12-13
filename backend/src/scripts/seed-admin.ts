import 'dotenv/config';
import { BcryptPasswordHasher } from '../auth/bcrypt-password-hasher.js';
import { PrismaUserRepository } from '../auth/prisma-user-repository.js';
import { seedAdmin } from '../auth/seed-admin.js';
import { loadEnv } from '../config/env.js';
import { createPrismaClient } from '../shared/database/prisma-client.js';

// Usage: set ADMIN_EMAIL and ADMIN_PASSWORD (and optionally ADMIN_NAME) in .env, then
//   npm run db:seed-admin
const env = loadEnv(process.env);
const prisma = createPrismaClient(env.DATABASE_URL);

try {
  const outcome = await seedAdmin(new PrismaUserRepository(prisma), new BcryptPasswordHasher(), {
    name: process.env.ADMIN_NAME ?? 'Admin',
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  console.log(outcome === 'created' ? `Created admin ${process.env.ADMIN_EMAIL}` : 'Admin already exists; nothing to do');
} catch (error) {
  console.error(`Could not seed the admin: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
