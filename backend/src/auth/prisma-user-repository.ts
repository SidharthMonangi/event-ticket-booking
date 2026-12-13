import type { PrismaClient } from '../generated/prisma/client.js';
import type { NewUser, User } from './user.js';
import type { UserRepository } from './user-repository.js';

/** UserRepository backed by Postgres through Prisma. */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findFirst({ where: { email } });
  }

  async create(user: NewUser): Promise<User> {
    return this.prisma.user.create({ data: user });
  }
}
