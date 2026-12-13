import type { PrismaClient } from '../generated/prisma/client.js';
import { isUniqueConstraintViolation } from '../shared/database/prisma-errors.js';
import { ConflictError } from '../shared/errors.js';
import type { Event, EventChanges, NewEvent } from './event.js';
import type { EventRepository } from './event-repository.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** EventRepository backed by Postgres through Prisma. */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Event | null> {
    // The id column is a Postgres uuid, which refuses other strings; such an id names no event.
    if (!UUID.test(id)) return null;
    return this.prisma.event.findUnique({ where: { id } });
  }

  async update(id: string, changes: EventChanges): Promise<Event> {
    try {
      return await this.prisma.event.update({ where: { id }, data: changes });
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictError('Event code is already in use');
      }
      throw error;
    }
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { eventCode } });
  }

  async findStartingAfter(instant: Date): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: { dateTime: { gt: instant } },
      orderBy: { dateTime: 'asc' },
    });
  }

  async create(event: NewEvent): Promise<Event> {
    try {
      return await this.prisma.event.create({ data: event });
    } catch (error) {
      // The unique index is the real guarantee against concurrent creates with the same code.
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictError('Event code is already in use');
      }
      throw error;
    }
  }
}
