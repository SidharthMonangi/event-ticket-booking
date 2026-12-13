import { EVENT_CATEGORIES, type EventCategory, type EventSummary } from '../events/events-api';

/** The admin event form, in human terms: local date-time (datetime-local input), dollars. */
export interface EventFormValues {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

export type EventFormField = keyof EventFormValues;
export type EventFormErrors = Partial<Record<EventFormField, string>>;

/** The body POST /api/events (with seats) and PUT /api/events/:id (without) accept. */
export type EventBody = Omit<EventSummary, 'id' | 'seatsAvailable'> & { seatsAvailable?: number };

export type EventBodyResult = { ok: true; body: EventBody } | { ok: false; errors: EventFormErrors };

export const EMPTY_EVENT_FORM: EventFormValues = {
  eventCode: '',
  name: '',
  venue: '',
  category: EVENT_CATEGORIES[0],
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

/**
 * Converts the form into the API's terms. Only what cannot be converted is checked here; rules
 * on the text fields stay with the API, which reports them per field, so they live in one place.
 */
export function toEventBody(values: EventFormValues, options: { withSeats: boolean }): EventBodyResult {
  const errors: EventFormErrors = {};

  const when = values.dateTime ? new Date(values.dateTime) : null;
  if (!when || Number.isNaN(when.getTime())) errors.dateTime = 'Choose a date and time.';

  const price = values.ticketPrice.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(price)) errors.ticketPrice = 'Enter a price such as 25 or 19.99.';

  const seats = Number(values.seatsAvailable);
  if (options.withSeats && !(Number.isInteger(seats) && seats >= 1 && values.seatsAvailable.trim() !== '')) {
    errors.seatsAvailable = 'Enter a whole number of seats, at least 1.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const body: EventBody = {
    eventCode: values.eventCode,
    name: values.name,
    venue: values.venue,
    category: values.category,
    // A datetime-local value has no zone, so new Date reads it as local time: the admin's clock.
    dateTime: when!.toISOString(),
    ticketPrice: Math.round(Number(price) * 100),
  };
  if (options.withSeats) body.seatsAvailable = seats;
  return { ok: true, body };
}

/** The edit form for an existing event: its instant shown in local time, its cents as dollars. */
export function formFromEvent(event: EventSummary): EventFormValues {
  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toDateTimeLocal(new Date(event.dateTime)),
    ticketPrice: (event.ticketPrice / 100).toFixed(2),
    seatsAvailable: String(event.seatsAvailable),
  };
}

/** "YYYY-MM-DDTHH:mm" in local time, the format a datetime-local input takes. */
function toDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
