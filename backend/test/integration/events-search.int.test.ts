import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { EventCategory } from '../../src/events/event.js';
import { bearerFor } from '../support/auth-tokens.js';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';

interface SeedEvent {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
}

/** A fixed catalogue: the searches below only read, so it is seeded once. */
const CATALOGUE: SeedEvent[] = [
  { eventCode: 'PAST-JAZZ', name: 'Jazz Night', venue: 'Blue Note Hall', category: 'concert', dateTime: '2020-06-01T19:00:00Z', ticketPrice: 2500 },
  { eventCode: 'JAZZ-2030', name: 'Jazz Night', venue: 'Blue Note Hall', category: 'concert', dateTime: '2030-06-01T19:00:00Z', ticketPrice: 2500 },
  { eventCode: 'ROCK-2030', name: 'Rock Festival', venue: 'City Stadium', category: 'concert', dateTime: '2030-07-15T18:00:00Z', ticketPrice: 8000 },
  { eventCode: 'DEV-2030', name: 'DevConf', venue: 'Expo Centre', category: 'conference', dateTime: '2030-03-10T09:00:00Z', ticketPrice: 15000 },
  { eventCode: 'CUP-2030', name: 'Cup Final', venue: 'City Stadium', category: 'sports', dateTime: '2030-05-20T15:00:00Z', ticketPrice: 4000 },
  { eventCode: 'HAMLET-2030', name: 'Hamlet', venue: 'Royal Theatre', category: 'theatre', dateTime: '2030-09-01T19:30:00Z', ticketPrice: 0 },
];

describe('GET /api/events/search', () => {
  const app = buildTestApp();

  beforeAll(async () => {
    await resetDatabase();
    await testPrisma.event.createMany({
      data: CATALOGUE.map((event) => ({ ...event, dateTime: new Date(event.dateTime), seatsAvailable: 100 })),
    });
  });
  afterAll(() => testPrisma.$disconnect());

  async function search(query: Record<string, string>) {
    return request(app)
      .get('/api/events/search')
      .query(query)
      .set('Authorization', await bearerFor('USER'));
  }

  async function codesFor(query: Record<string, string>): Promise<string[]> {
    const response = await search(query);
    expect(response.status).toBe(200);
    return response.body.events.map((event: { eventCode: string }) => event.eventCode);
  }

  it('returns every upcoming event, soonest first, when no filter is given', async () => {
    expect(await codesFor({})).toEqual(['DEV-2030', 'CUP-2030', 'JAZZ-2030', 'ROCK-2030', 'HAMLET-2030']);
  });

  it('matches part of the name, ignoring case, and never returns past events', async () => {
    expect(await codesFor({ name: 'jAzZ' })).toEqual(['JAZZ-2030']);
  });

  it('matches part of the venue, ignoring case', async () => {
    expect(await codesFor({ venue: 'stadium' })).toEqual(['CUP-2030', 'ROCK-2030']);
  });

  it('combines filters with AND', async () => {
    expect(await codesFor({ name: 'cup', venue: 'stadium' })).toEqual(['CUP-2030']);
  });

  it('filters by category', async () => {
    expect(await codesFor({ category: 'concert' })).toEqual(['JAZZ-2030', 'ROCK-2030']);
  });

  it('filters by an inclusive price range in cents', async () => {
    expect(await codesFor({ minPrice: '2500', maxPrice: '8000' })).toEqual([
      'CUP-2030',
      'JAZZ-2030',
      'ROCK-2030',
    ]);
  });

  it('treats a price bound of 0 as a real bound (free events)', async () => {
    expect(await codesFor({ maxPrice: '0' })).toEqual(['HAMLET-2030']);
  });

  it('filters by an inclusive date range', async () => {
    const range = { from: '2030-05-20T15:00:00Z', to: '2030-07-15T18:00:00Z' };
    expect(await codesFor(range)).toEqual(['CUP-2030', 'JAZZ-2030', 'ROCK-2030']);
  });

  it('accepts bounds with a non-UTC offset', async () => {
    // 2030-03-10T09:00Z is 14:30 in India; this range ends one minute before it.
    expect(await codesFor({ to: '2030-03-10T14:29:00+05:30' })).toEqual([]);
  });

  it('still excludes past events when "from" is in the past', async () => {
    expect(await codesFor({ from: '2019-01-01T00:00:00Z', name: 'jazz' })).toEqual(['JAZZ-2030']);
  });

  it('treats a blank text filter as no filter', async () => {
    expect(await codesFor({ name: '   ' })).toHaveLength(5);
  });

  it('responds 401 without a token', async () => {
    const response = await request(app).get('/api/events/search');

    expect(response.status).toBe(401);
  });

  it.each([
    ['category is unknown', { category: 'opera' }, 'category'],
    ['minPrice is not whole cents', { minPrice: '25.50' }, 'minPrice'],
    ['maxPrice is negative', { maxPrice: '-1' }, 'maxPrice'],
    ['from is not a date', { from: 'tomorrow' }, 'from'],
    ['to has no time zone offset', { to: '2030-06-01T19:00:00' }, 'to'],
    ['minPrice is above maxPrice', { minPrice: '5000', maxPrice: '1000' }, 'minPrice'],
    ['from is after to', { from: '2030-08-01T00:00:00Z', to: '2030-07-01T00:00:00Z' }, 'from'],
    ['an unknown parameter is sent', { city: 'Pune' }, 'city'],
  ])('responds 400 VALIDATION_ERROR when %s', async (_case, query, path) => {
    const response = await search(query);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path })]),
    );
  });

  it('responds 400 when a parameter is repeated', async () => {
    const response = await request(app)
      .get('/api/events/search?category=concert&category=sports')
      .set('Authorization', await bearerFor('USER'));

    expect(response.status).toBe(400);
  });
});
