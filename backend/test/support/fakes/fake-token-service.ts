import type { TokenClaims, TokenService } from '../../../src/auth/token-service.js';
import type { User } from '../../../src/auth/user.js';

/** Encodes the claims in plain text so tests can see exactly what the service asked for. */
export class FakeTokenService implements TokenService {
  async issue(user: Pick<User, 'id' | 'role'>): Promise<string> {
    return `token-for:${user.id}:${user.role}`;
  }

  async verify(token: string): Promise<TokenClaims> {
    const [, userId = '', role] = token.split(':');
    return { userId, role: role === 'ADMIN' ? 'ADMIN' : 'USER' };
  }
}
