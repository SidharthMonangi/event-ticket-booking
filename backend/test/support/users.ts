import { randomUUID } from 'node:crypto';
import type { Role } from '../../src/auth/user.js';
import { bearerFor } from './auth-tokens.js';
import { testPrisma } from './database.js';

/**
 * Inserts a user row and returns it with a Bearer header for it. Needed wherever a route stores
 * something that references the caller (bookings), because the foreign key requires the row.
 */
export async function createUser(role: Role = 'USER') {
  const user = await testPrisma.user.create({
    data: {
      name: `Test ${role}`,
      email: `${randomUUID()}@example.com`,
      passwordHash: 'not-a-real-hash',
      role,
    },
  });
  return { user, authorization: await bearerFor(role, user.id) };
}
