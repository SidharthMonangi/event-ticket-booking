import { randomUUID } from 'node:crypto';
import type {
  Booking,
  BookingRequest,
  BookingWithEvent,
} from '../../../src/bookings/booking.js';
import type { BookingRepository } from '../../../src/bookings/booking-repository.js';
import { BusinessRuleError } from '../../../src/shared/errors.js';
import type { InMemoryEventRepository } from './in-memory-event-repository.js';

/** Test double for BookingRepository: same contract, sharing the fake event store for seats. */
export class InMemoryBookingRepository implements BookingRepository {
  private readonly bookingsById = new Map<string, Booking>();

  constructor(private readonly events: InMemoryEventRepository) {}

  async bookSeats({ userId, eventId, tickets, bookedAt }: BookingRequest): Promise<Booking> {
    const event = await this.events.findById(eventId);
    if (!event || event.seatsAvailable < tickets || event.dateTime.getTime() <= bookedAt.getTime()) {
      throw new BusinessRuleError('Not enough seats available');
    }
    this.events.save({ ...event, seatsAvailable: event.seatsAvailable - tickets });

    const booking: Booking = {
      id: randomUUID(),
      userId,
      eventId,
      tickets,
      totalPrice: event.ticketPrice * tickets,
      bookedAt,
      status: 'CONFIRMED',
    };
    this.bookingsById.set(booking.id, booking);
    return booking;
  }

  async findById(id: string): Promise<BookingWithEvent | null> {
    const booking = this.bookingsById.get(id);
    return booking ? this.withEvent(booking) : null;
  }

  async cancel(id: string): Promise<Booking> {
    const booking = this.bookingsById.get(id);
    if (!booking || booking.status !== 'CONFIRMED') {
      throw new BusinessRuleError('This booking is already cancelled');
    }
    const event = await this.events.findById(booking.eventId);
    if (!event) throw new Error(`Fake has no event ${booking.eventId}`);
    this.events.save({ ...event, seatsAvailable: event.seatsAvailable + booking.tickets });

    const cancelled: Booking = { ...booking, status: 'CANCELLED' };
    this.bookingsById.set(id, cancelled);
    return cancelled;
  }

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const mine = this.all()
      .filter((booking) => booking.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());
    return Promise.all(mine.map((booking) => this.withEvent(booking)));
  }

  private async withEvent(booking: Booking): Promise<BookingWithEvent> {
    const event = await this.events.findById(booking.eventId);
    if (!event) throw new Error(`Fake has no event ${booking.eventId}`);
    const { id, eventCode, name, venue, category, dateTime } = event;
    return { ...booking, event: { id, eventCode, name, venue, category, dateTime } };
  }

  /** Test helper: overwrite a stored booking, e.g. to mark it cancelled. */
  save(booking: Booking): void {
    this.bookingsById.set(booking.id, booking);
  }

  /** Test helper: everything stored. */
  all(): Booking[] {
    return [...this.bookingsById.values()];
  }
}
