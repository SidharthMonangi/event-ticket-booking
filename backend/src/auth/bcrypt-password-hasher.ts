import bcrypt from 'bcryptjs';
import type { PasswordHasher } from './password-hasher.js';

/**
 * bcrypt via the pure-JS bcryptjs package (no native build on Windows or deploy hosts).
 * Cost 12 in production; tests pass a low cost so the suite stays fast.
 */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly costFactor = 12) {}

  async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, this.costFactor);
  }

  async verify(plainPassword: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, passwordHash);
  }
}
