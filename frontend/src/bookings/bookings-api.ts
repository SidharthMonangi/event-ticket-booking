import type { EventSummary } from '../events/events-api';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

/**
 * One of the signed-in user's bookings, as GET /api/bookings/me returns it. totalPrice is in
 * cents, fixed at booking time; `cancellable` is decided by the API (confirmed, not yet started).
 */
export interface MyBooking {
  id: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancellable: boolean;
  event: Pick<EventSummary, 'id' | 'eventCode' | 'name' | 'venue' | 'category' | 'dateTime'>;
}
