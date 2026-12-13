import { ConflictError } from '../shared/errors.js';
import type { PasswordHasher } from './password-hasher.js';
import type { TokenService } from './token-service.js';
import type { PublicUser } from './user.js';
import type { UserRepository } from './user-repository.js';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const email = input.email.toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new ConflictError('Email is already registered');
    }

    const user = await this.users.create({
      name: input.name,
      email,
      passwordHash: await this.passwordHasher.hash(input.password),
      role: 'USER',
    });
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }

  async login(input: LoginInput): Promise<LoginResult> {
    const user = await this.users.findByEmail(input.email);
    if (!user) throw new Error('Unknown email');

    const token = await this.tokenService.issue(user);
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return { token, user: publicUser };
  }
}
