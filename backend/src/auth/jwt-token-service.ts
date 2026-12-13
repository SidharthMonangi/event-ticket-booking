import { jwtVerify, SignJWT } from 'jose';
import { systemClock, type Clock } from '../shared/clock.js';
import { AuthenticationError } from '../shared/errors.js';
import type { TokenClaims, TokenService } from './token-service.js';
import type { Role, User } from './user.js';

/** Short-lived access tokens: a leaked token is useful for an hour at most. */
const TOKEN_LIFETIME_MS = 60 * 60 * 1000;

/** Issues HS256-signed JWTs whose subject is the user id, with the role as a claim. */
export class JwtTokenService implements TokenService {
  private readonly key: Uint8Array;

  constructor(
    secret: string,
    private readonly clock: Clock = systemClock,
  ) {
    this.key = new TextEncoder().encode(secret);
  }

  async issue(user: Pick<User, 'id' | 'role'>): Promise<string> {
    const issuedAt = this.clock();
    return new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt(issuedAt)
      .setExpirationTime(new Date(issuedAt.getTime() + TOKEN_LIFETIME_MS))
      .sign(this.key);
  }

  async verify(token: string): Promise<TokenClaims> {
    try {
      const { payload } = await jwtVerify(token, this.key, { currentDate: this.clock() });
      return { userId: payload.sub as string, role: payload.role as Role };
    } catch {
      throw new AuthenticationError('Invalid or expired token');
    }
  }
}
