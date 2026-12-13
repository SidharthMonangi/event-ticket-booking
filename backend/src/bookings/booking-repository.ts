import type { Booking, BookingRequest } from './booking.js';

/** Persistence port for bookings; the service depends on this, never on Prisma. */
export interface BookingRepository {
  /**
   * In one atomic step: takes `tickets` seats from the event only if that many are left and it
   * starts after `bookedAt`, then stores a CONFIRMED booking priced at the event's current
   * ticket price. Throws BusinessRuleError if the seats are no longer there (a lost race).
   */
  bookSeats(request: BookingRequest): Promise<Booking>;
}
