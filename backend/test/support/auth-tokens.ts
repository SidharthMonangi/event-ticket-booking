import { randomUUID } from 'node:crypto';
import { JwtTokenService } from '../../src/auth/jwt-token-service.js';
import type { Role } from '../../src/auth/user.js';
import { TEST_JWT_SECRET } from './build-test-app.js';

/**
 * A valid Bearer header for a caller with `role`, signed with the test secret.
 * The guards trust the signed claims, so no user row is needed for routes that only authorise.
 */
export async function bearerFor(role: Role, userId: string = randomUUID()): Promise<string> {
  const token = await new JwtTokenService(TEST_JWT_SECRET).issue({ id: userId, role });
  return `Bearer ${token}`;
}
