import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearerFor } from '../support/auth-tokens.js';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';

describe('POST /api/events/:id/add-seats', () => {
  const app = buildTestApp();
  let eventId: string;

  beforeEach(async () => {
    await resetDatabase();
    const event = await testPrisma.event.create({
      data: {
        eventCode: 'JAZZ-2030',
        name: 'Jazz Night',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: new Date('2030-06-01T19:00:00Z'),
        ticketPrice: 2500,
        seatsAvailable: 0,
      },
    });
    eventId = event.id;
  });
  afterAll(() => testPrisma.$disconnect());

  const seatsLeft = async () =>
    (await testPrisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;

  async function addSeats(body: unknown, role: 'ADMIN' | 'USER' = 'ADMIN', id = eventId) {
    return request(app)
      .post(`/api/events/${id}/add-seats`)
      .set('Authorization', await bearerFor(role))
      .send(body as object);
  }

  it('responds 200 with the event and its new seat count, reopening a sold-out event', async () => {
    const response = await addSeats({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ id: eventId, eventCode: 'JAZZ-2030', seatsAvailable: 50 });
    expect(await seatsLeft()).toBe(50);
  });

  it('adds to what is there rather than replacing it', async () => {
    await addSeats({ seats: 50 });
    await addSeats({ seats: 25 });

    expect(await seatsLeft()).toBe(75);
  });

  it('responds 401 without a token', async () => {
    const response = await request(app).post(`/api/events/${eventId}/add-seats`).send({ seats: 5 });

    expect(response.status).toBe(401);
    expect(await seatsLeft()).toBe(0);
  });

  it('responds 403 for a non-admin', async () => {
    const response = await addSeats({ seats: 5 }, 'USER');

    expect(response.status).toBe(403);
    expect(await seatsLeft()).toBe(0);
  });

  it.each([
    ['seats is zero', { seats: 0 }],
    ['seats is negative', { seats: -5 }],
    ['seats is a fraction', { seats: 2.5 }],
    ['seats is a string', { seats: '5' }],
    ['seats is missing', {}],
    ['an unknown field is sent', { seats: 5, ticketPrice: 1 }],
  ])('responds 400 VALIDATION_ERROR and keeps the seats when %s', async (_case, body) => {
    const response = await addSeats(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(await seatsLeft()).toBe(0);
  });

  it.each([
    ['an unknown id', '00000000-0000-4000-8000-000000000000'],
    ['a malformed id', 'not-a-uuid'],
  ])('responds 404 NOT_FOUND for %s', async (_case, id) => {
    const response = await addSeats({ seats: 5 }, 'ADMIN', id);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
