import type { MyBooking } from './bookings-api';

/** "1 ticket", "3 tickets" */
export function ticketCount(tickets: number): string {
  return tickets === 1 ? '1 ticket' : `${tickets} tickets`;
}

/** "3 tickets for Jazz Night" */
export function ticketsFor(booking: MyBooking): string {
  return `${ticketCount(booking.tickets)} for ${booking.event.name}`;
}
