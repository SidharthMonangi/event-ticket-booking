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

  it.each([
    ['an unknown id', '00000000-0000-4000-8000-000000000000'],
    ['a malformed id', 'not-a-uuid'],
  ])('responds 404 NOT_FOUND for %s', async (_case, id) => {
    const response = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', await bearerFor('ADMIN'))
      .send(changes);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
  });

  it("responds 409 CONFLICT when taking another event's code and changes nothing", async () => {
    await testPrisma.event.create({
      data: { ...(await storedEvent()), id: undefined, eventCode: 'ROCK-2030', name: 'Rock Night' },
    });

    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', await bearerFor('ADMIN'))
      .send({ ...changes, eventCode: 'rock-2030' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
    expect((await storedEvent()).eventCode).toBe('JAZZ-2030');
  });

  it('responds 422 BUSINESS_RULE_VIOLATION when moving the date into the past', async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', await bearerFor('ADMIN'))
      .send({ ...changes, dateTime: '2020-01-01T19:00:00Z' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('BUSINESS_RULE_VIOLATION');
    expect((await storedEvent()).dateTime).toEqual(new Date('2030-06-01T19:00:00Z'));
  });

  it.each([
    ['seatsAvailable is sent (seats are not editable here)', { seatsAvailable: 500 }, 'seatsAvailable'],
    ['a field is missing (PUT replaces every editable field)', { ticketPrice: undefined }, 'ticketPrice'],
    ['name is blank', { name: '   ' }, 'name'],
    ['dateTime has no time zone offset', { dateTime: '2030-06-01T22:00:00' }, 'dateTime'],
  ])('responds 400 VALIDATION_ERROR and changes nothing when %s', async (_case, override, path) => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', await bearerFor('ADMIN'))
      .send({ ...changes, ...override });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path })]),
    );
    expect(await storedEvent()).toMatchObject({ name: 'Jazz Night', seatsAvailable: 120 });
  });
});
