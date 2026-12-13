import type { EventCategory, EventSummary } from '../events/events-api';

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

export type EventBody = Omit<EventSummary, 'id' | 'seatsAvailable'> & { seatsAvailable?: number };

export type EventBodyResult =
  | { ok: true; body: EventBody }
  | { ok: false; errors: Partial<Record<EventFormField, string>> };

export const EMPTY_EVENT_FORM = {} as EventFormValues;

export function toEventBody(_values: EventFormValues, _options: { withSeats: boolean }): EventBodyResult {
  return { ok: false, errors: {} };
}

export function formFromEvent(_event: EventSummary): EventFormValues {
  return EMPTY_EVENT_FORM;
}
