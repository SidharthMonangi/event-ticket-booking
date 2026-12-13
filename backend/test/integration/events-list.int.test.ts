import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearerFor } from '../support/auth-tokens.js';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';

describe('GET /api/events', () => {
  const app = buildTestApp();

  /** Inserted directly: the API would refuse to create the past event. */
  async function seedEvent(eventCode: string, dateTime: string, seatsAvailable = 50) {
    await testPrisma.event.create({
      data: {
        eventCode,
        name: `Event ${eventCode}`,
        venue: 'Main Hall',
        category: 'conference',
        dateTime: new Date(dateTime),
        ticketPrice: 1000,
        seatsAvailable,
      },
    });
  }

  beforeEach(resetDatabase);
  afterAll(() => testPrisma.$disconnect());

  it('responds 200 with upcoming events only, soonest first, including sold-out ones', async () => {
    await seedEvent('PAST-2020', '2020-05-01T10:00:00Z');
    await seedEvent('LATER-2031', '2031-03-01T10:00:00Z');
    await seedEvent('SOLD-OUT-2030', '2030-09-01T10:00:00Z', 0);
    await seedEvent('SOONER-2030', '2030-01-15T10:00:00Z');

    const response = await request(app).get('/api/events').set('Authorization', await bearerFor('USER'));

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'SOONER-2030',
      'SOLD-OUT-2030',
      'LATER-2031',
    ]);
    expect(response.body.events[0]).toEqual({
      id: expect.any(String),
      eventCode: 'SOONER-2030',
      name: 'Event SOONER-2030',
      venue: 'Main Hall',
      category: 'conference',
      dateTime: '2030-01-15T10:00:00.000Z',
      ticketPrice: 1000,
      seatsAvailable: 50,
    });
  });

  it('responds 200 with an empty list when nothing is upcoming', async () => {
    await seedEvent('PAST-2020', '2020-05-01T10:00:00Z');

    const response = await request(app).get('/api/events').set('Authorization', await bearerFor('USER'));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: [] });
  });

  it('responds 401 without a token: listing events requires login', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
