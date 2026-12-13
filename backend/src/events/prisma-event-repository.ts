import { Prisma, type PrismaClient } from '../generated/prisma/client.js';
import { ConflictError } from '../shared/errors.js';
import type { Event, NewEvent } from './event.js';
import type { EventRepository } from './event-repository.js';

/** Prisma's error code for a unique-constraint violation. */
const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

/** EventRepository backed by Postgres through Prisma. */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { eventCode } });
  }

  async create(event: NewEvent): Promise<Event> {
    try {
      return await this.prisma.event.create({ data: event });
    } catch (error) {
      // The unique index is the real guarantee against concurrent creates with the same code.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
      ) {
        throw new ConflictError('Event code is already in use');
      }
      throw error;
    }
  }
}
