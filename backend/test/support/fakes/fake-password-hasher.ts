import type { PasswordHasher } from '../../../src/auth/password-hasher.js';

/** Deterministic, instant stand-in for bcrypt: makes the stored hash predictable in assertions. */
export class FakePasswordHasher implements PasswordHasher {
  /** How many password checks ran; lets tests prove a check happens even for unknown emails. */
  verifyCalls = 0;

  async hash(plainPassword: string): Promise<string> {
    return `hashed:${plainPassword}`;
  }

  async verify(plainPassword: string, passwordHash: string): Promise<boolean> {
    this.verifyCalls += 1;
    return passwordHash === `hashed:${plainPassword}`;
  }
}
