import { z } from 'zod';

/** Strict: unknown fields such as `role` are rejected, so nobody can register as admin. */
export const registerSchema = z.strictObject({
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required'),
  email: z.email({ error: 'Email must be a valid email address' }),
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
});

/**
 * Only shape is checked at login, not the registration rules (email format, password length):
 * a credential that breaks those rules simply fails to match, with the same 401 as any other.
 */
export const loginSchema = z.strictObject({
  email: z.string({ error: 'Email is required' }).min(1, 'Email is required'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});
