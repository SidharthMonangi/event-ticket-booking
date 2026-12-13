import type { Booking, BookingRequest, BookingWithEvent } from './booking.js';

/** Persistence port for bookings; the service depends on this, never on Prisma. */
export interface BookingRepository {
  /**
   * In one atomic step: takes `tickets` seats from the event only if that many are left and it
   * starts after `bookedAt`, then stores a CONFIRMED booking priced at the event's current
   * ticket price. Throws BusinessRuleError if the seats are no longer there (a lost race).
   */
  bookSeats(request: BookingRequest): Promise<Booking>;
  findById(id: string): Promise<BookingWithEvent | null>;
  /**
   * In one atomic step: marks the booking CANCELLED only while it is still CONFIRMED, and adds
   * its tickets back to the event's seats. Throws BusinessRuleError if it was already cancelled
   * (a lost race with another cancel), so seats are never returned twice.
   */
  cancel(id: string): Promise<Booking>;
  /** The user's bookings of any status, newest first, each with its event summary. */
  findByUser(userId: string): Promise<BookingWithEvent[]>;
}
