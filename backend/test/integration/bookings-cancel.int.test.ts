import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';
import { createUser } from '../support/users.js';

describe('POST /api/bookings/:id/cancel', () => {
  const app = buildTestApp();
  let owner: Awaited<ReturnType<typeof createUser>>;
  let eventId: string;
  let bookingId: string;

  beforeEach(async () => {
    await resetDatabase();
    owner = await createUser();
    const event = await testPrisma.event.create({
      data: {
        eventCode: 'JAZZ-2030',
        name: 'Jazz Night',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: new Date('2030-06-01T19:00:00Z'),
        ticketPrice: 2500,
        seatsAvailable: 117,
      },
    });
    eventId = event.id;
    const booking = await testPrisma.booking.create({
      data: { userId: owner.user.id, eventId, tickets: 3, totalPrice: 7500, bookedAt: new Date('2026-12-01T10:00:00Z') },
    });
    bookingId = booking.id;
  });
  afterAll(() => testPrisma.$disconnect());

  const seatsLeft = async () =>
    (await testPrisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;
  const status = async () =>
    (await testPrisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).status;

  const cancel = (authorization: string, id = bookingId) =>
    request(app).post(`/api/bookings/${id}/cancel`).set('Authorization', authorization);

  it('responds 200 with the cancelled booking and returns its seats', async () => {
    const response = await cancel(owner.authorization);

    expect(response.status).toBe(200);
    expect(response.body.booking).toMatchObject({ id: bookingId, status: 'CANCELLED', tickets: 3, totalPrice: 7500 });
    expect(await status()).toBe('CANCELLED');
    expect(await seatsLeft()).toBe(120);
  });

  it('responds 401 without a token', async () => {
    const response = await request(app).post(`/api/bookings/${bookingId}/cancel`);

    expect(response.status).toBe(401);
    expect(await status()).toBe('CONFIRMED');
  });

  it("responds 403 FORBIDDEN for someone else's booking, even an admin's attempt", async () => {
    for (const role of ['USER', 'ADMIN'] as const) {
      const stranger = await createUser(role);

      const response = await cancel(stranger.authorization);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    }
    expect(await status()).toBe('CONFIRMED');
    expect(await seatsLeft()).toBe(117);
  });

  it.each([
    ['an unknown id', '00000000-0000-4000-8000-000000000000'],
    ['a malformed id', 'not-a-uuid'],
  ])('responds 404 NOT_FOUND for %s', async (_case, id) => {
    const response = await cancel(owner.authorization, id);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('responds 422 the second time and returns the seats only once', async () => {
    await cancel(owner.authorization);

    const response = await cancel(owner.authorization);

    expect(response.status).toBe(422);
    expect(response.body.error).toMatchObject({
      code: 'BUSINESS_RULE_VIOLATION',
      message: 'This booking is already cancelled',
    });
    expect(await seatsLeft()).toBe(120);
  });

  it('responds 422 once the event has started', async () => {
    await testPrisma.event.update({ where: { id: eventId }, data: { dateTime: new Date('2020-01-01T00:00:00Z') } });

    const response = await cancel(owner.authorization);

    expect(response.status).toBe(422);
    expect(response.body.error.message).toBe('This event has already started');
    expect(await status()).toBe('CONFIRMED');
    expect(await seatsLeft()).toBe(117);
  });

  it('returns the seats exactly once when the owner cancels several times at once', async () => {
    const statuses = (await Promise.all(Array.from({ length: 5 }, () => cancel(owner.authorization)))).map(
      (response) => response.status,
    );

    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    expect(statuses.filter((s) => s === 422)).toHaveLength(4);
    expect(await seatsLeft()).toBe(120);
  });
});
