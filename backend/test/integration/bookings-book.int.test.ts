import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';
import { createUser } from '../support/users.js';

describe('POST /api/events/:id/book', () => {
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
        seatsAvailable: 120,
      },
    });
    eventId = event.id;
  });
  afterAll(() => testPrisma.$disconnect());

  const seatsLeft = async () =>
    (await testPrisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;

  it('responds 201 with a confirmed booking, stores it and takes the seats', async () => {
    const { user, authorization } = await createUser();
    const before = Date.now();

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', authorization)
      .send({ tickets: 3 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      booking: {
        id: expect.any(String),
        userId: user.id,
        eventId,
        tickets: 3,
        totalPrice: 7500,
        bookedAt: expect.any(String),
        status: 'CONFIRMED',
      },
    });
    const bookedAt = new Date(response.body.booking.bookedAt).getTime();
    expect(bookedAt).toBeGreaterThanOrEqual(before);
    expect(bookedAt).toBeLessThanOrEqual(Date.now());

    expect(await seatsLeft()).toBe(117);
    const rows = await testPrisma.$queryRaw<
      { user_id: string; event_id: string; tickets: number; total_price: number; status: string }[]
    >`SELECT user_id::text, event_id::text, tickets, total_price, status::text FROM bookings`;
    expect(rows).toEqual([
      { user_id: user.id, event_id: eventId, tickets: 3, total_price: 7500, status: 'CONFIRMED' },
    ]);
  });

  it('responds 401 without a token and keeps the seats', async () => {
    const response = await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
    expect(await seatsLeft()).toBe(120);
  });
});
