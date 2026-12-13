import type { TokenService } from '../../../src/auth/token-service.js';
import type { User } from '../../../src/auth/user.js';

/** Encodes the claims in plain text so tests can see exactly what the service asked for. */
export class FakeTokenService implements TokenService {
  async issue(user: Pick<User, 'id' | 'role'>): Promise<string> {
    return `token-for:${user.id}:${user.role}`;
  }
}
