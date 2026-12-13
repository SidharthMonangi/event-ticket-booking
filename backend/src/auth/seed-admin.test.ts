import { describe, expect, it } from 'vitest';
import { FakePasswordHasher } from '../../test/support/fakes/fake-password-hasher.js';
import { InMemoryUserRepository } from '../../test/support/fakes/in-memory-user-repository.js';
import { seedAdmin } from './seed-admin.js';

function setup() {
  const users = new InMemoryUserRepository();
  const hasher = new FakePasswordHasher();
  return { users, hasher, seed: (input: Record<string, unknown>) => seedAdmin(users, hasher, input) };
}

const admin = { name: 'Site Admin', email: 'Admin@Example.com', password: 'a-long-admin-password' };

describe('seedAdmin', () => {
  it('creates an ADMIN with a hashed password and a normalised email', async () => {
    const { users, hasher, seed } = setup();

    await expect(seed(admin)).resolves.toBe('created');

    const stored = await users.findByEmail('admin@example.com');
    expect(stored).toMatchObject({ name: 'Site Admin', email: 'admin@example.com', role: 'ADMIN' });
    expect(stored!.passwordHash).not.toBe(admin.password);
    await expect(hasher.verify(admin.password, stored!.passwordHash)).resolves.toBe(true);
  });

  it('leaves an existing admin untouched, so it is safe to run again', async () => {
    const { users, seed } = setup();
    await seed(admin);
    const before = await users.findByEmail('admin@example.com');

    await expect(seed({ ...admin, password: 'a-different-password' })).resolves.toBe('unchanged');

    expect(await users.findByEmail('admin@example.com')).toEqual(before);
  });

  it('refuses to turn an existing regular user into an admin', async () => {
    const { users, seed } = setup();
    await users.create({ name: 'Asha', email: 'admin@example.com', passwordHash: 'x', role: 'USER' });

    await expect(seed(admin)).rejects.toThrow('admin@example.com is already registered as a regular user');
    expect((await users.findByEmail('admin@example.com'))!.role).toBe('USER');
  });

  it.each([
    ['a missing email', { ...admin, email: undefined }, 'Email must be a valid email address'],
    ['a short password', { ...admin, password: 'short' }, 'Password must be at least 8 characters'],
  ])('rejects %s with the registration rules', async (_case, input, message) => {
    const { users, seed } = setup();

    await expect(seed(input)).rejects.toThrow(message);
    expect(await users.findByEmail('admin@example.com')).toBeNull();
  });
});
