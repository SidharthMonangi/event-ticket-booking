import type { PasswordHasher } from '../../../src/auth/password-hasher.js';

/** Deterministic, instant stand-in for bcrypt: makes the stored hash predictable in assertions. */
export class FakePasswordHasher implements PasswordHasher {
  async hash(plainPassword: string): Promise<string> {
    return `hashed:${plainPassword}`;
  }
}
