import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearerFor } from '../support/auth-tokens.js';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';
import { createUser } from '../support/users.js';

describe('DELETE /api/events/:id', () => {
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

  it('responds 204 with no body and removes the event', async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', await bearerFor('ADMIN'));

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(await testPrisma.event.count()).toBe(0);
  });

  it('responds 401 without a token and keeps the event', async () => {
    const response = await request(app).delete(`/api/events/${eventId}`);

    expect(response.status).toBe(401);
    expect(await testPrisma.event.count()).toBe(1);
  });

  it('responds 403 for a non-admin and keeps the event', async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', await bearerFor('USER'));

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(await testPrisma.event.count()).toBe(1);
  });

  it.each([
    ['an unknown id', '00000000-0000-4000-8000-000000000000'],
    ['a malformed id', 'not-a-uuid'],
  ])('responds 404 NOT_FOUND for %s', async (_case, id) => {
    const response = await request(app)
      .delete(`/api/events/${id}`)
      .set('Authorization', await bearerFor('ADMIN'));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
    expect(await testPrisma.event.count()).toBe(1);
  });

  it('responds 409 CONFLICT and keeps the event when it has bookings', async () => {
    const { user } = await createUser();
    await testPrisma.booking.create({
      data: { userId: user.id, eventId, tickets: 2, totalPrice: 5000, bookedAt: new Date() },
    });

    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', await bearerFor('ADMIN'));

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: { code: 'CONFLICT', message: 'This event has bookings and cannot be deleted' },
    });
    expect(await testPrisma.event.count()).toBe(1);
  });
});
