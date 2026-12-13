import type { EventRepository } from '../events/event-repository.js';
import { systemClock, type Clock } from '../shared/clock.js';
import { NotFoundError } from '../shared/errors.js';
import type { Booking } from './booking.js';
import type { BookingRepository } from './booking-repository.js';

export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');

    return this.bookings.bookSeats({ userId, eventId, tickets, bookedAt: this.clock() });
  }
}
