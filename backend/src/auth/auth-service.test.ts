import { describe, expect, it } from 'vitest';
import { FakePasswordHasher } from '../../test/support/fakes/fake-password-hasher.js';
import { FakeTokenService } from '../../test/support/fakes/fake-token-service.js';
import { InMemoryUserRepository } from '../../test/support/fakes/in-memory-user-repository.js';
import { AuthenticationError, ConflictError } from '../shared/errors.js';
import { AuthService } from './auth-service.js';

function setup() {
  const users = new InMemoryUserRepository();
  const passwordHasher = new FakePasswordHasher();
  const service = new AuthService(users, passwordHasher, new FakeTokenService());
  return { users, passwordHasher, service };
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

describe('AuthService.login', () => {
  async function setupWithRegisteredUser() {
    const context = setup();
    await context.service.register(registration);
    return context;
  }

  it('returns a token for the user and the user without the password hash, for valid credentials', async () => {
    const { service } = await setupWithRegisteredUser();

    const result = await service.login({ email: 'asha@example.com', password: 'correct-horse' });

    expect(result.user).toEqual({
      id: expect.any(String),
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
      createdAt: expect.any(Date),
    });
    expect(result.token).toBe(`token-for:${result.user.id}:USER`);
  });

  it('rejects an unknown email with AuthenticationError, still running a password check', async () => {
    const { service, passwordHasher } = await setupWithRegisteredUser();
    passwordHasher.verifyCalls = 0;

    const attempt = service.login({ email: 'nobody@example.com', password: 'correct-horse' });

    await expect(attempt).rejects.toBeInstanceOf(AuthenticationError);
    await expect(attempt).rejects.toThrow('Invalid email or password');
    // Comparing against a dummy hash keeps response time the same as for a wrong password,
    // so timing cannot reveal which emails are registered.
    expect(passwordHasher.verifyCalls).toBe(1);
  });

  it('rejects a wrong password with the same AuthenticationError as an unknown email', async () => {
    const { service } = await setupWithRegisteredUser();

    const attempt = service.login({ email: 'asha@example.com', password: 'wrong-password' });

    await expect(attempt).rejects.toBeInstanceOf(AuthenticationError);
    await expect(attempt).rejects.toThrow('Invalid email or password');
  });

  it('accepts the email in any letter case', async () => {
    const { service } = await setupWithRegisteredUser();

    const result = await service.login({ email: 'Asha@EXAMPLE.com', password: 'correct-horse' });

    expect(result.user.email).toBe('asha@example.com');
  });
});
