import { SignJWT } from 'jose';
import type { TokenClaims, TokenService } from './token-service.js';
import type { User } from './user.js';

/** Short-lived access tokens: a leaked token is useful for an hour at most. */
const TOKEN_LIFETIME = '1h';

/** Issues HS256-signed JWTs whose subject is the user id, with the role as a claim. */
export class JwtTokenService implements TokenService {
  private readonly key: Uint8Array;

  constructor(secret: string) {
    this.key = new TextEncoder().encode(secret);
  }

  async issue(user: Pick<User, 'id' | 'role'>): Promise<string> {
    return new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(TOKEN_LIFETIME)
      .sign(this.key);
  }

  async verify(_token: string): Promise<TokenClaims> {
    throw new Error('Not implemented');
  }
}
