import type { PrismaClient } from '../generated/prisma/client.js';
import {
  isForeignKeyViolation,
  isUniqueConstraintViolation,
} from '../shared/database/prisma-errors.js';
import { ConflictError } from '../shared/errors.js';
import type { Event, EventChanges, EventSearchCriteria, NewEvent } from './event.js';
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

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { eventCode } });
  }

  async findStartingAfter(instant: Date): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: { dateTime: { gt: instant } },
      orderBy: { dateTime: 'asc' },
    });
  }

  async search(criteria: EventSearchCriteria, instant: Date): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: {
        // Upcoming only, whatever "from" says; the range narrows it further.
        dateTime: { gt: instant, gte: criteria.from, lte: criteria.to },
        // Prisma escapes % and _ in `contains`, so user text is matched literally.
        name: criteria.name ? { contains: criteria.name, mode: 'insensitive' } : undefined,
        venue: criteria.venue ? { contains: criteria.venue, mode: 'insensitive' } : undefined,
        category: criteria.category,
        // undefined bounds are ignored by Prisma; 0 is a real bound.
        ticketPrice: { gte: criteria.minPrice, lte: criteria.maxPrice },
      },
      orderBy: { dateTime: 'asc' },
    });
  }

  async create(event: NewEvent): Promise<Event> {
    return this.withUniqueEventCode(() => this.prisma.event.create({ data: event }));
  }

  async update(id: string, changes: EventChanges): Promise<Event> {
    return this.withUniqueEventCode(() => this.prisma.event.update({ where: { id }, data: changes }));
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    // seats_available = seats_available + n in SQL, so a concurrent booking's decrement is kept.
    return this.prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  }

  async delete(id: string): Promise<void> {
    try {
      await this.prisma.event.delete({ where: { id } });
    } catch (error) {
      // bookings.event_id is ON DELETE RESTRICT: the database refuses, even mid-race with a booking.
      if (isForeignKeyViolation(error)) {
        throw new ConflictError('This event has bookings and cannot be deleted');
      }
      throw error;
    }
  }

  /**
   * The unique index on event_code is the real guarantee against concurrent writes that both
   * passed the service's "code taken?" check; this turns its violation into a domain error.
   */
  private async withUniqueEventCode(write: () => Promise<Event>): Promise<Event> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictError('Event code is already in use');
      }
      throw error;
    }
  }
}
