import { describe, expect, it } from 'vitest';
import { anEvent } from '../test/fixtures';
import { EMPTY_EVENT_FORM, formFromEvent, toEventBody, type EventFormValues } from './event-form';

const filled: EventFormValues = {
  eventCode: 'JAZZ-2030',
  name: 'Jazz Night',
  venue: 'Blue Note Hall',
  category: 'concert',
  dateTime: '2030-06-01T19:30',
  ticketPrice: '25.5',
  seatsAvailable: '100',
};

describe('toEventBody', () => {
  it("turns the form into the API's body: local date-time to an ISO instant, dollars to cents", () => {
    expect(toEventBody(filled, { withSeats: true })).toEqual({
      ok: true,
      body: {
        eventCode: 'JAZZ-2030',
        name: 'Jazz Night',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: new Date(2030, 5, 1, 19, 30).toISOString(),
        ticketPrice: 2550,
        seatsAvailable: 100,
      },
    });
  });

  it('leaves seats out when editing, since the API changes seats only through bookings and add-seats', () => {
    const result = toEventBody(filled, { withSeats: false });

    if (!result.ok) throw new Error(`expected a body, got ${JSON.stringify(result.errors)}`);
    expect(result.body).not.toHaveProperty('seatsAvailable');
    expect(result.body).toHaveProperty('ticketPrice', 2550);
  });

  it.each([
    ['ticketPrice', 'abc', 'Enter a price such as 25 or 19.99.'],
    ['ticketPrice', '-1', 'Enter a price such as 25 or 19.99.'],
    ['ticketPrice', '1.999', 'Enter a price such as 25 or 19.99.'],
    ['ticketPrice', '', 'Enter a price such as 25 or 19.99.'],
    ['dateTime', '', 'Choose a date and time.'],
    ['seatsAvailable', '0', 'Enter a whole number of seats, at least 1.'],
    ['seatsAvailable', '2.5', 'Enter a whole number of seats, at least 1.'],
  ] as const)('reports %s "%s" as a field error instead of sending it', (field, value, message) => {
    expect(toEventBody({ ...filled, [field]: value }, { withSeats: true })).toEqual({
      ok: false,
      errors: { [field]: message },
    });
  });

  it('leaves text fields for the API to validate', () => {
    const result = toEventBody({ ...filled, name: '', eventCode: '!' }, { withSeats: true });

    expect(result.ok).toBe(true);
  });
});

describe('formFromEvent', () => {
  it('fills the edit form from an event, in local time and dollars', () => {
    const event = anEvent({ dateTime: new Date(2030, 5, 1, 19, 30).toISOString(), ticketPrice: 2550 });

    expect(formFromEvent(event)).toEqual({
      eventCode: 'JAZZ-2030',
      name: 'Jazz Night',
      venue: 'Blue Note Hall',
      category: 'concert',
      dateTime: '2030-06-01T19:30',
      ticketPrice: '25.50',
      seatsAvailable: '120',
    });
  });

  it('round-trips through toEventBody unchanged', () => {
    const event = anEvent({ dateTime: new Date(2030, 5, 1, 19, 30).toISOString() });
    const result = toEventBody(formFromEvent(event), { withSeats: false });

    expect(result).toMatchObject({ ok: true, body: { dateTime: event.dateTime, ticketPrice: event.ticketPrice } });
  });

  it('starts a new event blank, in the first category', () => {
    expect(EMPTY_EVENT_FORM).toMatchObject({ name: '', category: 'concert', seatsAvailable: '' });
  });
});
