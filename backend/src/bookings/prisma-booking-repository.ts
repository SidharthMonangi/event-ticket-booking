import type { PrismaClient } from '../generated/prisma/client.js';
import { BusinessRuleError } from '../shared/errors.js';
import type { Booking, BookingRequest, BookingWithEvent } from './booking.js';
import type { BookingRepository } from './booking-repository.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The event columns a booking is listed with (BookingEventSummary). */
const EVENT_SUMMARY = {
  id: true,
  eventCode: true,
  name: true,
  venue: true,
  category: true,
  dateTime: true,
} as const;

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

  async findById(id: string): Promise<BookingWithEvent | null> {
    // The id column is a Postgres uuid, which refuses other strings; such an id names no booking.
    if (!UUID.test(id)) return null;
    return this.prisma.booking.findUnique({
      where: { id },
      include: { event: { select: EVENT_SUMMARY } },
    });
  }

  async cancel(id: string): Promise<Booking> {
    return this.prisma.$transaction(async (tx) => {
      // Conditional update: only a CONFIRMED booking flips, and the row lock makes concurrent
      // cancels queue, so exactly one wins and the seats are returned once.
      const flipped = await tx.booking.updateMany({
        where: { id, status: 'CONFIRMED' },
        data: { status: 'CANCELLED' },
      });
      if (flipped.count === 0) throw new BusinessRuleError('This booking is already cancelled');

      const booking = await tx.booking.findUniqueOrThrow({ where: { id } });
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      return booking;
    });
  }

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      include: { event: { select: EVENT_SUMMARY } },
    });
  }
}
