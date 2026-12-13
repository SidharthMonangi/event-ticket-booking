import { Prisma, type PrismaClient } from '../generated/prisma/client.js';
import { ConflictError } from '../shared/errors.js';
import type { NewUser, User } from './user.js';
import type { UserRepository } from './user-repository.js';

/** Prisma's error code for a unique-constraint violation. */
const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

/** UserRepository backed by Postgres through Prisma. */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async create(user: NewUser): Promise<User> {
    try {
      return await this.prisma.user.create({ data: user });
    } catch (error) {
      // The unique index on email is the real guarantee: it catches concurrent registrations
      // that both passed the service's lookup.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
      ) {
        throw new ConflictError('Email is already registered');
      }
      throw error;
    }
  }
}
