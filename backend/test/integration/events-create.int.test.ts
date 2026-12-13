import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearerFor } from '../support/auth-tokens.js';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';

describe('POST /api/events', () => {
  const app = buildTestApp();
  const jazzNight = {
    eventCode: 'jazz-2030',
    name: 'Jazz Night',
    venue: 'Blue Note Hall',
    category: 'concert',
    dateTime: '2030-06-01T19:00:00.000Z',
    ticketPrice: 2500,
    seatsAvailable: 120,
  };

  beforeEach(resetDatabase);
  afterAll(() => testPrisma.$disconnect());

  it('responds 201 with the created event and stores it', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', await bearerFor('ADMIN'))
      .send(jazzNight);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      event: { ...jazzNight, eventCode: 'JAZZ-2030', id: expect.any(String) },
    });

    const rows = await testPrisma.$queryRaw<
      { event_code: string; date_time: Date; ticket_price: number; seats_available: number }[]
    >`SELECT event_code, date_time, ticket_price, seats_available FROM events`;
    expect(rows).toEqual([
      {
        event_code: 'JAZZ-2030',
        date_time: new Date('2030-06-01T19:00:00.000Z'),
        ticket_price: 2500,
        seats_available: 120,
      },
    ]);
  });
});
