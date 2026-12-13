import type { EventRepository } from '../events/event-repository.js';
import { systemClock, type Clock } from '../shared/clock.js';
import { BusinessRuleError, ForbiddenError, NotFoundError } from '../shared/errors.js';
import type { Booking, MyBooking } from './booking.js';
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

    const now = this.clock();
    if (event.dateTime.getTime() <= now.getTime()) {
      throw new BusinessRuleError('This event has already started');
    }
    if (tickets > event.seatsAvailable) {
      throw new BusinessRuleError(notEnoughSeatsMessage(event.seatsAvailable));
    }

    // These checks give clear errors; bookSeats re-checks atomically, so a race cannot oversell.
    return this.bookings.bookSeats({ userId, eventId, tickets, bookedAt: now });
  }

  async cancel(userId: string, bookingId: string): Promise<Booking> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
    if (booking.event.dateTime.getTime() <= this.clock().getTime()) {
      throw new BusinessRuleError('This event has already started');
    }
    return this.bookings.cancel(bookingId);
  }

  /** The user's bookings, newest first; cancellable uses the same rule as cancel itself. */
  async listMine(userId: string): Promise<MyBooking[]> {
    const now = this.clock();
    const bookings = await this.bookings.findByUser(userId);
    return bookings.map((booking) => ({
      ...booking,
      cancellable: booking.status === 'CONFIRMED' && booking.event.dateTime.getTime() > now.getTime(),
    }));
  }
}

function notEnoughSeatsMessage(seatsLeft: number): string {
  if (seatsLeft === 0) return 'This event is sold out';
  return seatsLeft === 1 ? 'Only 1 seat is available' : `Only ${seatsLeft} seats are available`;
}
