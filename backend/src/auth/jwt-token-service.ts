import { jwtVerify, SignJWT, type JWTPayload } from 'jose';
import { systemClock, type Clock } from '../shared/clock.js';
import { AuthenticationError } from '../shared/errors.js';
import type { TokenClaims, TokenService } from './token-service.js';
import { isRole, type User } from './user.js';

/** Short-lived access tokens: a leaked token is useful for an hour at most. */
const TOKEN_LIFETIME_MS = 60 * 60 * 1000;

/** The only algorithm accepted on verify, so a token cannot choose a weaker one. */
const ALGORITHM = 'HS256';

/** One message for every bad token, so callers learn nothing about why it was refused. */
const INVALID_TOKEN = 'Invalid or expired token';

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
      .setProtectedHeader({ alg: ALGORITHM })
      .setSubject(user.id)
      .setIssuedAt(issuedAt)
      .setExpirationTime(new Date(issuedAt.getTime() + TOKEN_LIFETIME_MS))
      .sign(this.key);
  }

  async verify(token: string): Promise<TokenClaims> {
    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, this.key, {
        algorithms: [ALGORITHM],
        currentDate: this.clock(),
      }));
    } catch {
      throw new AuthenticationError(INVALID_TOKEN);
    }

    const { sub, role } = payload;
    if (typeof sub !== 'string' || !sub || !isRole(role)) {
      throw new AuthenticationError(INVALID_TOKEN);
    }
    return { userId: sub, role };
  }
}
