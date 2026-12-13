import type { PasswordHasher } from './password-hasher.js';
import type { PublicUser } from './user.js';
import type { UserRepository } from './user-repository.js';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(_input: RegisterInput): Promise<PublicUser> {
    throw new Error('Not implemented');
  }
}
