import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';
import { createUser } from '../support/users.js';

describe('GET /api/bookings/me', () => {
  const app = buildTestApp();

  beforeEach(resetDatabase);
  afterAll(() => testPrisma.$disconnect());

  async function seedEvent(eventCode: string, dateTime: string) {
    return testPrisma.event.create({
      data: {
        eventCode,
        name: `Event ${eventCode}`,
        venue: 'Main Hall',
        category: 'conference',
        dateTime: new Date(dateTime),
        ticketPrice: 1000,
        seatsAvailable: 50,
      },
    });
  }

  async function seedBooking(userId: string, eventId: string, bookedAt: string, status: 'CONFIRMED' | 'CANCELLED' = 'CONFIRMED') {
    return testPrisma.booking.create({
      data: { userId, eventId, tickets: 2, totalPrice: 2000, bookedAt: new Date(bookedAt), status },
    });
  }

  it("responds 200 with only the caller's bookings, newest first, with event details", async () => {
    const me = await createUser();
    const other = await createUser();
    const upcoming = await seedEvent('UP-2030', '2030-03-01T10:00:00Z');
    const past = await seedEvent('PAST-2020', '2020-03-01T10:00:00Z');
    const older = await seedBooking(me.user.id, past.id, '2020-01-01T10:00:00Z');
    const newer = await seedBooking(me.user.id, upcoming.id, '2026-12-01T10:00:00Z');
    const cancelled = await seedBooking(me.user.id, upcoming.id, '2026-11-01T10:00:00Z', 'CANCELLED');
    await seedBooking(other.user.id, upcoming.id, '2026-12-05T10:00:00Z');

    const response = await request(app).get('/api/bookings/me').set('Authorization', me.authorization);

    expect(response.status).toBe(200);
    expect(response.body.bookings.map((b: { id: string }) => b.id)).toEqual([newer.id, cancelled.id, older.id]);
    expect(response.body.bookings[0]).toEqual({
      id: newer.id,
      userId: me.user.id,
      eventId: upcoming.id,
      tickets: 2,
      totalPrice: 2000,
      bookedAt: '2026-12-01T10:00:00.000Z',
      status: 'CONFIRMED',
      cancellable: true,
      event: {
        id: upcoming.id,
        eventCode: 'UP-2030',
        name: 'Event UP-2030',
        venue: 'Main Hall',
        category: 'conference',
        dateTime: '2030-03-01T10:00:00.000Z',
      },
    });
    expect(response.body.bookings.map((b: { cancellable: boolean }) => b.cancellable)).toEqual([true, false, false]);
  });

  it('responds 200 with an empty list when the caller has no bookings', async () => {
    const me = await createUser();

    const response = await request(app).get('/api/bookings/me').set('Authorization', me.authorization);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ bookings: [] });
  });

  it('responds 401 without a token', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });
});
