import type { PrismaClient } from '../generated/prisma/client.js';
import { BusinessRuleError } from '../shared/errors.js';
import type { Booking, BookingRequest, BookingWithEvent } from './booking.js';
import type { BookingRepository } from './booking-repository.js';

/** BookingRepository backed by Postgres through Prisma. */
export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async bookSeats({ userId, eventId, tickets, bookedAt }: BookingRequest): Promise<Booking> {
    return this.prisma.$transaction(async (tx) => {
      // Conditional decrement: one UPDATE that only succeeds while enough seats are left and the
      // event has not started. Postgres row-locks the event, so concurrent bookings queue here
      // and each sees the seats the previous one left: no overselling.
      const taken = await tx.event.updateMany({
        where: { id: eventId, seatsAvailable: { gte: tickets }, dateTime: { gt: bookedAt } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      if (taken.count === 0) throw new BusinessRuleError('Not enough seats available');

      // Read the price under the same lock, so the snapshot matches the seats just taken.
      const { ticketPrice } = await tx.event.findUniqueOrThrow({
        where: { id: eventId },
        select: { ticketPrice: true },
      });
      return tx.booking.create({
        data: { userId, eventId, tickets, totalPrice: ticketPrice * tickets, bookedAt },
      });
    });
  }

  async findById(_id: string): Promise<BookingWithEvent | null> {
    throw new Error('Not implemented');
  }

  async cancel(_id: string): Promise<Booking> {
    throw new Error('Not implemented');
  }

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      include: {
        event: {
          select: { id: true, eventCode: true, name: true, venue: true, category: true, dateTime: true },
        },
      },
    });
  }
}
