import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearerFor } from '../support/auth-tokens.js';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';

describe('PUT /api/events/:id', () => {
  const app = buildTestApp();
  const changes = {
    eventCode: 'jazz-2030-late',
    name: 'Jazz Night: Late Show',
    venue: 'Riverside Arena',
    category: 'concert',
    dateTime: '2030-06-01T22:00:00.000Z',
    ticketPrice: 3000,
  };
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
        seatsAvailable: 120,
      },
    });
    eventId = event.id;
  });
  afterAll(() => testPrisma.$disconnect());

  const storedEvent = () => testPrisma.event.findUniqueOrThrow({ where: { id: eventId } });

  it('responds 200 with the updated event and stores it, keeping the seats', async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', await bearerFor('ADMIN'))
      .send(changes);

    expect(response.status).toBe(200);
    const expected = { ...changes, id: eventId, eventCode: 'JAZZ-2030-LATE', seatsAvailable: 120 };
    expect(response.body).toEqual({ event: expected });
    expect(await storedEvent()).toEqual({ ...expected, dateTime: new Date(changes.dateTime) });
  });

  it('responds 401 without a token and changes nothing', async () => {
    const response = await request(app).put(`/api/events/${eventId}`).send(changes);

    expect(response.status).toBe(401);
    expect((await storedEvent()).name).toBe('Jazz Night');
  });

  it('responds 403 for a non-admin and changes nothing', async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', await bearerFor('USER'))
      .send(changes);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect((await storedEvent()).name).toBe('Jazz Night');
  });
});
