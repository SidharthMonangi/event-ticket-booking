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

  it('responds 401 without a token and stores nothing', async () => {
    const response = await request(app).post('/api/events').send(jazzNight);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
    expect(await testPrisma.event.count()).toBe(0);
  });

  it('responds 403 for a non-admin and stores nothing', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', await bearerFor('USER'))
      .send(jazzNight);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(await testPrisma.event.count()).toBe(0);
  });

  it('responds 409 CONFLICT when the event code is already in use, in any letter case', async () => {
    const admin = await bearerFor('ADMIN');
    await request(app).post('/api/events').set('Authorization', admin).send(jazzNight);

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send({ ...jazzNight, eventCode: 'JAZZ-2030', name: 'Another Jazz Night' });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: { code: 'CONFLICT', message: 'Event code is already in use' },
    });
    expect(await testPrisma.event.count()).toBe(1);
  });

  it('responds 422 BUSINESS_RULE_VIOLATION when the date and time is in the past', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', await bearerFor('ADMIN'))
      .send({ ...jazzNight, dateTime: '2020-01-01T19:00:00Z' });

    expect(response.status).toBe(422);
    expect(response.body).toEqual({
      error: {
        code: 'BUSINESS_RULE_VIOLATION',
        message: 'Event date and time must be in the future',
      },
    });
    expect(await testPrisma.event.count()).toBe(0);
  });

  it.each([
    ['eventCode is too short', { eventCode: 'AB' }, 'eventCode'],
    ['eventCode has a space', { eventCode: 'JAZZ 2030' }, 'eventCode'],
    ['name is missing', { name: undefined }, 'name'],
    ['name is blank', { name: '   ' }, 'name'],
    ['venue is missing', { venue: undefined }, 'venue'],
    ['category is unknown', { category: 'opera' }, 'category'],
    ['dateTime is not a date', { dateTime: 'next friday' }, 'dateTime'],
    ['dateTime has no time zone offset', { dateTime: '2030-06-01T19:00:00' }, 'dateTime'],
    ['ticketPrice is not whole cents', { ticketPrice: 25.5 }, 'ticketPrice'],
    ['ticketPrice is negative', { ticketPrice: -1 }, 'ticketPrice'],
    ['ticketPrice is a string', { ticketPrice: '2500' }, 'ticketPrice'],
    ['seatsAvailable is zero', { seatsAvailable: 0 }, 'seatsAvailable'],
    ['seatsAvailable exceeds a 32-bit integer', { seatsAvailable: 2_147_483_648 }, 'seatsAvailable'],
    ['an unknown field is sent', { id: 'chosen-by-client' }, 'id'],
  ])('responds 400 VALIDATION_ERROR and stores nothing when %s', async (_case, override, path) => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', await bearerFor('ADMIN'))
      .send({ ...jazzNight, ...override });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path })]),
    );
    expect(await testPrisma.event.count()).toBe(0);
  });
});
