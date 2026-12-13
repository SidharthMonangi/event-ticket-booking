import { describe, expect, it } from 'vitest';
import { FakePasswordHasher } from '../../test/support/fakes/fake-password-hasher.js';
import { InMemoryUserRepository } from '../../test/support/fakes/in-memory-user-repository.js';
import { ConflictError } from '../shared/errors.js';
import { AuthService } from './auth-service.js';

function setup() {
  const users = new InMemoryUserRepository();
  const service = new AuthService(users, new FakePasswordHasher());
  return { users, service };
}

const registration = { name: 'Asha Rao', email: 'asha@example.com', password: 'correct-horse' };

describe('AuthService.register', () => {
  it('creates a user with the USER role and returns it without the password hash', async () => {
    const { users, service } = setup();

    const user = await service.register(registration);

    expect(user).toEqual({
      id: expect.any(String),
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
      createdAt: expect.any(Date),
    });
    expect(user).not.toHaveProperty('passwordHash');
    expect(users.all()).toHaveLength(1);
  });

  it('stores the password hashed, never in plain text', async () => {
    const { users, service } = setup();

    await service.register(registration);

    const [stored] = users.all();
    expect(stored?.passwordHash).toBe('hashed:correct-horse');
  });

  it('stores and returns the email in lowercase', async () => {
    const { users, service } = setup();

    const user = await service.register({ ...registration, email: 'Asha.Rao@Example.COM' });

    expect(user.email).toBe('asha.rao@example.com');
    expect(users.all()[0]?.email).toBe('asha.rao@example.com');
  });

  it('rejects an email that is already registered, ignoring case, with a ConflictError', async () => {
    const { users, service } = setup();
    await service.register(registration);

    const secondAttempt = service.register({
      name: 'Someone Else',
      email: 'ASHA@example.com',
      password: 'another-password',
    });

    await expect(secondAttempt).rejects.toBeInstanceOf(ConflictError);
    await expect(secondAttempt).rejects.toThrow('Email is already registered');
    expect(users.all()).toHaveLength(1);
  });
});
