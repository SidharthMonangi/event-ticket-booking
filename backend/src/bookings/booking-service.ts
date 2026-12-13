import type { EventRepository } from '../events/event-repository.js';
import { systemClock, type Clock } from '../shared/clock.js';
import type { Booking } from './booking.js';
import type { BookingRepository } from './booking-repository.js';

export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return this.bookings.bookSeats({ userId, eventId, tickets, bookedAt: this.clock() });
  }
}
