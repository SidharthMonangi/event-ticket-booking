import type { EventSummary } from '../events/events-api';

/** An upcoming event as GET /api/events returns it; override any field per test. */
export function anEvent(overrides: Partial<EventSummary> = {}): EventSummary {
  return {
    id: 'e1',
    eventCode: 'JAZZ-2030',
    name: 'Jazz Night',
    venue: 'Blue Note Hall',
    category: 'concert',
    dateTime: '2030-06-01T19:00:00.000Z',
    ticketPrice: 2500,
    seatsAvailable: 120,
    ...overrides,
  };
}
