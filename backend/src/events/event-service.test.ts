import { describe, expect, it } from 'vitest';
import { InMemoryEventRepository } from '../../test/support/fakes/in-memory-event-repository.js';
import { BusinessRuleError, ConflictError, NotFoundError } from '../shared/errors.js';
import { EventService, type CreateEventInput } from './event-service.js';

const NOW = new Date('2027-01-01T12:00:00Z');

function setup() {
  const events = new InMemoryEventRepository();
  const service = new EventService(events, () => NOW);
  return { events, service };
}

const jazzNight: CreateEventInput = {
  eventCode: 'JAZZ-2027',
  name: 'Jazz Night',
  venue: 'Blue Note Hall',
  category: 'concert',
  dateTime: new Date('2027-06-01T19:00:00Z'),
  ticketPrice: 2500,
  seatsAvailable: 120,
};

describe('EventService.create', () => {
  it('stores the event and returns it with an id', async () => {
    const { events, service } = setup();

    const event = await service.create(jazzNight);

    expect(event).toEqual({ ...jazzNight, id: expect.any(String) });
    expect(events.all()).toEqual([event]);
  });

  it('trims and uppercases the event code', async () => {
    const { service } = setup();

    const event = await service.create({ ...jazzNight, eventCode: '  jazz-2027 ' });

    expect(event.eventCode).toBe('JAZZ-2027');
  });

  it('rejects an event code already in use, in any letter case, with ConflictError', async () => {
    const { events, service } = setup();
    await service.create(jazzNight);

    const duplicate = service.create({ ...jazzNight, eventCode: 'jazz-2027', name: 'Other' });

    await expect(duplicate).rejects.toBeInstanceOf(ConflictError);
    await expect(duplicate).rejects.toThrow('Event code is already in use');
    expect(events.all()).toHaveLength(1);
  });

  it.each([
    ['in the past', '2026-12-31T12:00:00Z'],
    ['exactly now', '2027-01-01T12:00:00Z'],
  ])('rejects a date and time %s with BusinessRuleError', async (_case, iso) => {
    const { events, service } = setup();

    const attempt = service.create({ ...jazzNight, dateTime: new Date(iso) });

    await expect(attempt).rejects.toBeInstanceOf(BusinessRuleError);
    await expect(attempt).rejects.toThrow('Event date and time must be in the future');
    expect(events.all()).toHaveLength(0);
  });

  it('accepts a date and time one second from now', async () => {
    const { service } = setup();

    const event = await service.create({ ...jazzNight, dateTime: new Date('2027-01-01T12:00:01Z') });

    expect(event.dateTime).toEqual(new Date('2027-01-01T12:00:01Z'));
  });
});

describe('EventService.listUpcoming', () => {
  it('returns only events starting after now, soonest first', async () => {
    const { events, service } = setup();
    // Seeded straight into the repository: the create rules would refuse the past ones.
    const at = (eventCode: string, iso: string) =>
      events.create({ ...jazzNight, eventCode, dateTime: new Date(iso) });
    await at('PAST', '2026-12-31T12:00:00Z');
    await at('STARTS-NOW', '2027-01-01T12:00:00Z');
    await at('LATER', '2027-08-01T19:00:00Z');
    await at('SOONER', '2027-02-01T19:00:00Z');

    const upcoming = await service.listUpcoming();

    expect(upcoming.map((event) => event.eventCode)).toEqual(['SOONER', 'LATER']);
  });
});

describe('EventService.update', () => {
  const { seatsAvailable: _seats, ...jazzNightChanges } = jazzNight;

  async function setupWithJazzNight() {
    const context = setup();
    const existing = await context.service.create(jazzNight);
    return { ...context, existing };
  }

  it('replaces the editable fields and keeps the id and seats', async () => {
    const { events, service, existing } = await setupWithJazzNight();
    const changes = {
      ...jazzNightChanges,
      name: 'Jazz Night: Extended Set',
      venue: 'Riverside Arena',
      category: 'concert' as const,
      ticketPrice: 3000,
    };

    const updated = await service.update(existing.id, changes);

    expect(updated).toEqual({ ...changes, id: existing.id, seatsAvailable: 120 });
    expect(events.all()).toEqual([updated]);
  });

  it('rejects an unknown event with NotFoundError', async () => {
    const { service } = setup();

    const attempt = service.update('00000000-0000-4000-8000-000000000000', jazzNightChanges);

    await expect(attempt).rejects.toBeInstanceOf(NotFoundError);
    await expect(attempt).rejects.toThrow('Event not found');
  });

  it('normalises the code and lets the event keep its own code in any letter case', async () => {
    const { service, existing } = await setupWithJazzNight();

    const updated = await service.update(existing.id, { ...jazzNightChanges, eventCode: ' jazz-2027 ' });

    expect(updated.eventCode).toBe('JAZZ-2027');
  });

  it("rejects taking another event's code with ConflictError and changes nothing", async () => {
    const { events, service, existing } = await setupWithJazzNight();
    await service.create({ ...jazzNight, eventCode: 'ROCK-2027', name: 'Rock Night' });

    const attempt = service.update(existing.id, { ...jazzNightChanges, eventCode: 'rock-2027' });

    await expect(attempt).rejects.toBeInstanceOf(ConflictError);
    await expect(attempt).rejects.toThrow('Event code is already in use');
    expect((await events.findById(existing.id))?.eventCode).toBe('JAZZ-2027');
  });

  it.each([
    ['in the past', '2026-12-31T12:00:00Z'],
    ['exactly now', '2027-01-01T12:00:00Z'],
  ])('rejects moving the date to %s with BusinessRuleError and changes nothing', async (_label, iso) => {
    const { events, service, existing } = await setupWithJazzNight();

    const attempt = service.update(existing.id, { ...jazzNightChanges, dateTime: new Date(iso) });

    await expect(attempt).rejects.toBeInstanceOf(BusinessRuleError);
    await expect(attempt).rejects.toThrow('Event date and time must be in the future');
    expect(await events.findById(existing.id)).toEqual(existing);
  });

  it('allows other edits to an event that has already started when its date is unchanged', async () => {
    const { events, service } = setup();
    // Seeded directly: create would refuse a past date.
    const started = await events.create({ ...jazzNight, dateTime: new Date('2026-12-31T20:00:00Z') });
    const { id: _id, seatsAvailable: _s, ...startedChanges } = started;

    const updated = await service.update(started.id, { ...startedChanges, venue: 'Corrected Venue' });

    expect(updated.venue).toBe('Corrected Venue');
    expect(updated.dateTime).toEqual(started.dateTime);
  });
});

describe('EventService.delete', () => {
  it('removes the event and leaves the others', async () => {
    const { events, service } = setup();
    const jazz = await service.create(jazzNight);
    const rock = await service.create({ ...jazzNight, eventCode: 'ROCK-2027', name: 'Rock Night' });

    await service.delete(jazz.id);

    expect(events.all()).toEqual([rock]);
  });

  it('rejects an unknown event with NotFoundError', async () => {
    const { service } = setup();

    const attempt = service.delete('00000000-0000-4000-8000-000000000000');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundError);
    await expect(attempt).rejects.toThrow('Event not found');
  });
});

describe('EventService.addSeats', () => {
  it('adds the seats to the event and returns it', async () => {
    const { events, service } = setup();
    const event = await service.create(jazzNight);

    const updated = await service.addSeats(event.id, 50);

    expect(updated).toEqual({ ...event, seatsAvailable: 170 });
    expect(await events.findById(event.id)).toEqual(updated);
  });

  it('rejects an unknown event with NotFoundError', async () => {
    const { service } = setup();

    const attempt = service.addSeats('00000000-0000-4000-8000-000000000000', 5);

    await expect(attempt).rejects.toBeInstanceOf(NotFoundError);
    await expect(attempt).rejects.toThrow('Event not found');
  });
});
