export const BOOKING_STATUSES = ['CONFIRMED', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** A user's tickets for one event. totalPrice is fixed at booking time, in integer cents. */
export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** Ticket price at the moment of booking × tickets; later price changes do not touch it. */
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

/** What a caller asks for; the store prices it and assigns the id. */
export interface BookingRequest {
  userId: string;
  eventId: string;
  tickets: number;
  bookedAt: Date;
}
