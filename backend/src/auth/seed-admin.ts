import { registerSchema } from './auth-schemas.js';
import type { PasswordHasher } from './password-hasher.js';
import { normalizeEmail } from './user.js';
import type { UserRepository } from './user-repository.js';

export type SeedOutcome = 'created' | 'unchanged';

/**
 * Ensures an admin account exists. Registration only ever creates USERs, so this is the one way
 * an ADMIN comes into being. Idempotent: an existing admin is left as it is (its password is not
 * reset), and an existing regular user is never silently promoted.
 */
export async function seedAdmin(
  users: UserRepository,
  hasher: PasswordHasher,
  input: Record<string, unknown>,
): Promise<SeedOutcome> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((issue) => issue.message).join('; '));
  }
  const { name, password } = parsed.data;
  const email = normalizeEmail(parsed.data.email);

  const existing = await users.findByEmail(email);
  if (existing?.role === 'ADMIN') return 'unchanged';
  if (existing) throw new Error(`${email} is already registered as a regular user`);

  await users.create({ name, email, passwordHash: await hasher.hash(password), role: 'ADMIN' });
  return 'created';
}
