import type { NewUser, User } from './user.js';

/** Persistence port for users. Services depend on this, never on Prisma directly. */
export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  create(user: NewUser): Promise<User>;
}
