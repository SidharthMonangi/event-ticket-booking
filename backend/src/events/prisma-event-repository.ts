import type { PrismaClient } from '../generated/prisma/client.js';
import type { Event, NewEvent } from './event.js';
import type { EventRepository } from './event-repository.js';

/** EventRepository backed by Postgres through Prisma. */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.prisma.event.findFirst({ where: { eventCode } });
  }

  async create(event: NewEvent): Promise<Event> {
    return this.prisma.event.create({ data: event });
  }
}
