import { describe, expect, it } from 'vitest';
import { eventsApiPath } from './search-params';

const apiQuery = (path: string) => Object.fromEntries(new URL(path, 'http://x').searchParams);

describe('eventsApiPath', () => {
  it('lists upcoming events when no filter is set, ignoring blank ones', () => {
    expect(eventsApiPath(new URLSearchParams())).toBe('/api/events');
    expect(eventsApiPath(new URLSearchParams('name=&venue=%20%20&category='))).toBe('/api/events');
  });

  it('passes text filters and the category through to the search endpoint, trimmed', () => {
    const path = eventsApiPath(new URLSearchParams('name=%20jazz%20&venue=Hall&category=concert'));

    expect(path.startsWith('/api/events/search?')).toBe(true);
    expect(apiQuery(path)).toEqual({ name: 'jazz', venue: 'Hall', category: 'concert' });
  });

  it('turns dollar prices into whole cents', () => {
    expect(apiQuery(eventsApiPath(new URLSearchParams('minPrice=10&maxPrice=19.99')))).toEqual({
      minPrice: '1000',
      maxPrice: '1999',
    });
  });

  it("turns calendar dates into the start and end of those days in the viewer's time zone", () => {
    const query = apiQuery(eventsApiPath(new URLSearchParams('from=2027-03-01&to=2027-03-31')));

    expect(query).toEqual({
      from: new Date(2027, 2, 1, 0, 0, 0, 0).toISOString(),
      to: new Date(2027, 2, 31, 23, 59, 59, 999).toISOString(),
    });
  });

  it('leaves unparseable values out rather than sending them', () => {
    expect(eventsApiPath(new URLSearchParams('minPrice=abc&from=not-a-date&category=opera'))).toBe('/api/events');
  });
});
