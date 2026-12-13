import type { Event } from '../events/event.js';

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

/** The event details a booking list needs, so the UI does not fetch each event separately. */
export type BookingEventSummary = Pick<
  Event,
  'id' | 'eventCode' | 'name' | 'venue' | 'category' | 'dateTime'
>;

export interface BookingWithEvent extends Booking {
  event: BookingEventSummary;
}

/** A booking as its owner sees it: `cancellable` is decided here, so the UI cannot disagree. */
export interface MyBooking extends BookingWithEvent {
  cancellable: boolean;
}

/** What a caller asks for; the store prices it and assigns the id. */
export interface BookingRequest {
  userId: string;
  eventId: string;
  tickets: number;
  bookedAt: Date;
}
