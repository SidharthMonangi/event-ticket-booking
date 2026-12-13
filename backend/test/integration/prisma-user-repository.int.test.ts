import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaUserRepository } from '../../src/auth/prisma-user-repository.js';
import type { NewUser } from '../../src/auth/user.js';
import { ConflictError } from '../../src/shared/errors.js';
import { resetDatabase, testPrisma } from '../support/database.js';

describe('PrismaUserRepository', () => {
  const repository = new PrismaUserRepository(testPrisma);
  const asha: NewUser = { name: 'Asha Rao', email: 'asha@example.com', passwordHash: 'hash', role: 'USER' };

  beforeEach(resetDatabase);
  afterAll(() => testPrisma.$disconnect());

  // Simulates two concurrent registrations that both passed the service's "email taken?" check.
  it('rejects a second user with the same email with ConflictError, enforced by the database', async () => {
    await repository.create(asha);

    await expect(repository.create({ ...asha, name: 'Concurrent Asha' })).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(await testPrisma.user.count()).toBe(1);
  });
});
