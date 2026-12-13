import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaBookingRepository } from '../../src/bookings/prisma-booking-repository.js';
import { BusinessRuleError } from '../../src/shared/errors.js';
import { resetDatabase, testPrisma } from '../support/database.js';
import { createUser } from '../support/users.js';

describe('PrismaBookingRepository.bookSeats', () => {
  const repository = new PrismaBookingRepository(testPrisma);
  const NOW = new Date('2027-01-01T12:00:00Z');

  async function seedEvent(seatsAvailable: number, dateTime = '2030-06-01T19:00:00Z') {
    return testPrisma.event.create({
      data: {
        eventCode: 'JAZZ-2030',
        name: 'Jazz Night',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: new Date(dateTime),
        ticketPrice: 2500,
        seatsAvailable,
      },
    });
  }

  beforeEach(resetDatabase);
  afterAll(() => testPrisma.$disconnect());

  // The service already checked, but another booking took the seats in between (a lost race).
  it('refuses, stores nothing and keeps the seats when too few seats are left', async () => {
    const { user } = await createUser();
    const event = await seedEvent(1);

    await expect(
      repository.bookSeats({ userId: user.id, eventId: event.id, tickets: 2, bookedAt: NOW }),
    ).rejects.toBeInstanceOf(BusinessRuleError);

    expect(await testPrisma.booking.count()).toBe(0);
    expect((await testPrisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(1);
  });

  // The event started between the service's check and the write.
  it('refuses when the event has started by the time of the write', async () => {
    const { user } = await createUser();
    const event = await seedEvent(10, '2027-01-01T11:59:59Z');

    await expect(
      repository.bookSeats({ userId: user.id, eventId: event.id, tickets: 1, bookedAt: NOW }),
    ).rejects.toBeInstanceOf(BusinessRuleError);
    expect(await testPrisma.booking.count()).toBe(0);
  });
});
