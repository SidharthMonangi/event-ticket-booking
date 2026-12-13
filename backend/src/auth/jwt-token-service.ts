import type { TokenService } from './token-service.js';
import type { User } from './user.js';

export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  async issue(_user: Pick<User, 'id' | 'role'>): Promise<string> {
    throw new Error('Not implemented');
  }
}
