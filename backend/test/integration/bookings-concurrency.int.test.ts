import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';
import { createUser } from '../support/users.js';

/**
 * The service's seat check alone could be passed by many requests at once; these tests fire real
 * HTTP bookings in parallel and check the database never sells more seats than exist.
 */
describe('concurrent bookings', () => {
  const app = buildTestApp();

  beforeEach(resetDatabase);
  afterAll(() => testPrisma.$disconnect());

  async function seedEvent(seatsAvailable: number) {
    return testPrisma.event.create({
      data: {
        eventCode: 'HOT-2030',
        name: 'Sold Out Soon',
        venue: 'Tiny Club',
        category: 'concert',
        dateTime: new Date('2030-06-01T19:00:00Z'),
        ticketPrice: 1000,
        seatsAvailable,
      },
    });
  }

  async function raceFor(eventId: string, ticketsEach: number, buyers: number) {
    const callers = await Promise.all(Array.from({ length: buyers }, () => createUser()));
    const responses = await Promise.all(
      callers.map(({ authorization }) =>
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', authorization)
          .send({ tickets: ticketsEach }),
      ),
    );
    return responses.map((response) => response.status);
  }

  async function finalState(eventId: string) {
    const event = await testPrisma.event.findUniqueOrThrow({ where: { id: eventId } });
    const booked = await testPrisma.booking.aggregate({ where: { eventId }, _sum: { tickets: true } });
    return { seatsLeft: event.seatsAvailable, ticketsSold: booked._sum.tickets ?? 0 };
  }

  it('sells exactly the 10 seats when 25 users each try to book 1 at the same time', async () => {
    const event = await seedEvent(10);

    const statuses = await raceFor(event.id, 1, 25);

    expect(statuses.filter((status) => status === 201)).toHaveLength(10);
    expect(statuses.filter((status) => status === 422)).toHaveLength(15);
    expect(await finalState(event.id)).toEqual({ seatsLeft: 0, ticketsSold: 10 });
  });

  it('never splits the last seats across requests that each want more than are left', async () => {
    const event = await seedEvent(10);

    const statuses = await raceFor(event.id, 4, 6);

    expect(statuses.filter((status) => status === 201)).toHaveLength(2);
    expect(statuses.filter((status) => status === 422)).toHaveLength(4);
    expect(await finalState(event.id)).toEqual({ seatsLeft: 2, ticketsSold: 8 });
  });
});
