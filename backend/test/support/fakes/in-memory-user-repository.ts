import { randomUUID } from 'node:crypto';
import type { NewUser, User } from '../../../src/auth/user.js';
import type { UserRepository } from '../../../src/auth/user-repository.js';

/** Test double for UserRepository: same contract, stored in a Map, no database. */
export class InMemoryUserRepository implements UserRepository {
  private readonly usersById = new Map<string, User>();

  async findByEmail(email: string): Promise<User | null> {
    return [...this.usersById.values()].find((user) => user.email === email) ?? null;
  }

  async create(newUser: NewUser): Promise<User> {
    const user: User = { ...newUser, id: randomUUID(), createdAt: new Date() };
    this.usersById.set(user.id, user);
    return user;
  }

  /** Test helper: everything stored, including password hashes. */
  all(): User[] {
    return [...this.usersById.values()];
  }
}
