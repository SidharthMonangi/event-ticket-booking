import type { Role, User } from './user.js';

/** What a verified token tells us about the caller. */
export interface TokenClaims {
  userId: string;
  role: Role;
}

/** Issues and verifies access tokens. A port so services never depend on a JWT library. */
export interface TokenService {
  issue(user: Pick<User, 'id' | 'role'>): Promise<string>;
  /** Returns the token's claims, or throws AuthenticationError for any token it cannot trust. */
  verify(token: string): Promise<TokenClaims>;
}
