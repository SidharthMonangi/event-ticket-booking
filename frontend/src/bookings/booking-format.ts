import type { MyBooking } from './bookings-api';

/** "3 tickets for Jazz Night" */
export function ticketsFor(booking: MyBooking): string {
  return `${booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`} for ${booking.event.name}`;
}
