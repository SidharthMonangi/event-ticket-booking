import type { User } from './user.js';

/** Issues access tokens. A port so services never depend on a JWT library. */
export interface TokenService {
  issue(user: Pick<User, 'id' | 'role'>): Promise<string>;
}
