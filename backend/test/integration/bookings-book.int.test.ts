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

  async function book(body: unknown, id = eventId) {
    const { authorization } = await createUser();
    return request(app).post(`/api/events/${id}/book`).set('Authorization', authorization).send(body as object);
  }

  const bookingCount = () => testPrisma.booking.count();

  it.each([
    ['tickets is zero', { tickets: 0 }],
    ['tickets is negative', { tickets: -2 }],
    ['tickets is a fraction', { tickets: 1.5 }],
    ['tickets is a string', { tickets: '2' }],
    ['tickets is missing', {}],
    ['an unknown field is sent', { tickets: 1, userId: 'someone-else' }],
  ])('responds 400 VALIDATION_ERROR and keeps the seats when %s', async (_case, body) => {
    const response = await book(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(await seatsLeft()).toBe(120);
    expect(await bookingCount()).toBe(0);
  });

  it.each([
    ['an unknown id', '00000000-0000-4000-8000-000000000000'],
    ['a malformed id', 'not-a-uuid'],
  ])('responds 404 NOT_FOUND for %s', async (_case, id) => {
    const response = await book({ tickets: 1 }, id);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
  });

  it('responds 422 with what is left when more tickets are asked for than seats remain', async () => {
    const response = await book({ tickets: 121 });

    expect(response.status).toBe(422);
    expect(response.body).toEqual({
      error: { code: 'BUSINESS_RULE_VIOLATION', message: 'Only 120 seats are available' },
    });
    expect(await seatsLeft()).toBe(120);
    expect(await bookingCount()).toBe(0);
  });

  it('responds 422 when the event has already started', async () => {
    await testPrisma.event.update({
      where: { id: eventId },
      data: { dateTime: new Date('2020-01-01T00:00:00Z') },
    });

    const response = await book({ tickets: 1 });

    expect(response.status).toBe(422);
    expect(response.body.error.message).toBe('This event has already started');
    expect(await seatsLeft()).toBe(120);
  });

  it('keeps the booked total when an admin later changes the ticket price', async () => {
    const booked = await book({ tickets: 2 });
    expect(booked.body.booking.totalPrice).toBe(5000);

    const priceChange = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', (await createUser('ADMIN')).authorization)
      .send({
        eventCode: 'JAZZ-2030',
        name: 'Jazz Night',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: '2030-06-01T19:00:00.000Z',
        ticketPrice: 9900,
      });
    expect(priceChange.status).toBe(200);

    const stored = await testPrisma.booking.findUniqueOrThrow({ where: { id: booked.body.booking.id } });
    expect(stored.totalPrice).toBe(5000);
    expect((await book({ tickets: 1 })).body.booking.totalPrice).toBe(9900);
  });
});
