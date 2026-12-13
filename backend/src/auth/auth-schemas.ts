import { z } from 'zod';

/** Strict: unknown fields such as `role` are rejected, so nobody can register as admin. */
export const registerSchema = z.strictObject({
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required'),
  email: z.email({ error: 'Email must be a valid email address' }),
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
});
