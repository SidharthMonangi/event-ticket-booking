import type { PasswordHasher } from './password-hasher.js';
import type { UserRepository } from './user-repository.js';

export type SeedOutcome = 'created' | 'unchanged';

export async function seedAdmin(
  _users: UserRepository,
  _hasher: PasswordHasher,
  _input: Record<string, unknown>,
): Promise<SeedOutcome> {
  throw new Error('not implemented');
}
