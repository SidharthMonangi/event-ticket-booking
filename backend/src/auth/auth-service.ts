import { AuthenticationError, ConflictError } from '../shared/errors.js';
import type { PasswordHasher } from './password-hasher.js';
import type { TokenService } from './token-service.js';
import { normalizeEmail, toPublicUser, type PublicUser } from './user.js';
import type { UserRepository } from './user-repository.js';

/** One message for every credential failure, so responses never reveal whether an email exists. */
const INVALID_CREDENTIALS = 'Invalid email or password';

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
    const email = normalizeEmail(input.email);
    if (await this.users.findByEmail(email)) {
      throw new ConflictError('Email is already registered');
    }

    const user = await this.users.create({
      name: input.name,
      email,
      passwordHash: await this.passwordHasher.hash(input.password),
      role: 'USER',
    });
    return toPublicUser(user);
  }

  async login(input: LoginInput): Promise<LoginResult> {
    const user = await this.users.findByEmail(normalizeEmail(input.email));
    // Always run one password check, against a dummy hash when the email is unknown,
    // so response time cannot reveal which emails are registered.
    const passwordHash = user?.passwordHash ?? (await this.dummyPasswordHash());
    const passwordMatches = await this.passwordHasher.verify(input.password, passwordHash);
    if (!user || !passwordMatches) {
      throw new AuthenticationError(INVALID_CREDENTIALS);
    }

    const token = await this.tokenService.issue(user);
    return { token, user: toPublicUser(user) };
  }

  private dummyHash?: Promise<string>;

  /** Hashed once, lazily, with the same hasher as real passwords so the cost matches. */
  private dummyPasswordHash(): Promise<string> {
    this.dummyHash ??= this.passwordHasher.hash('timing-equaliser-not-a-real-password');
    return this.dummyHash;
  }
}
