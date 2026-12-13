import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { NewEvent } from '../../src/events/event.js';
import { PrismaEventRepository } from '../../src/events/prisma-event-repository.js';
import { ConflictError } from '../../src/shared/errors.js';
import { resetDatabase, testPrisma } from '../support/database.js';

describe('PrismaEventRepository', () => {
  const repository = new PrismaEventRepository(testPrisma);
  const jazzNight: NewEvent = {
    eventCode: 'JAZZ-2030',
    name: 'Jazz Night',
    venue: 'Blue Note Hall',
    category: 'concert',
    dateTime: new Date('2030-06-01T19:00:00Z'),
    ticketPrice: 2500,
    seatsAvailable: 120,
  };

  beforeEach(resetDatabase);
  afterAll(() => testPrisma.$disconnect());

  // Simulates two concurrent creates that both passed the service's "code taken?" check.
  it('rejects a second event with the same code with ConflictError, enforced by the database', async () => {
    await repository.create(jazzNight);

    await expect(repository.create({ ...jazzNight, name: 'Concurrent Jazz' })).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(await testPrisma.event.count()).toBe(1);
  });

  // Simulates a concurrent update that passed the service's "code taken?" check.
  it("rejects updating an event to another event's code with ConflictError, enforced by the database", async () => {
    await repository.create(jazzNight);
    const rock = await repository.create({ ...jazzNight, eventCode: 'ROCK-2030', name: 'Rock Night' });
    const { seatsAvailable: _seats, ...rockChanges } = rock;

    await expect(
      repository.update(rock.id, { ...rockChanges, eventCode: 'JAZZ-2030' }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect((await repository.findById(rock.id))?.eventCode).toBe('ROCK-2030');
  });
});
