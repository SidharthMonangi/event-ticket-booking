export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** A ticketed event. Money is integer cents (ticketPrice) to avoid floating-point rounding. */
export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** A UTC instant; clients format it in the viewer's time zone. */
  dateTime: Date;
  /** Price of one ticket in cents. */
  ticketPrice: number;
  seatsAvailable: number;
}

/** Event codes are unique regardless of case or surrounding spaces, so store one canonical form. */
export function normalizeEventCode(eventCode: string): string {
  return eventCode.trim().toUpperCase();
}

/** Fields an admin supplies to create an event; the store assigns the id. */
export type NewEvent = Omit<Event, 'id'>;

/** Optional search filters, combined with AND. Text matches are partial and case-insensitive. */
export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  /** Inclusive bounds on dateTime. */
  from?: Date;
  to?: Date;
  /** Inclusive bounds, in cents. */
  minPrice?: number;
  maxPrice?: number;
}

/** Fields an admin may replace on update. Seats change only through bookings and add-seats. */
export type EventChanges = Omit<NewEvent, 'seatsAvailable'>;
