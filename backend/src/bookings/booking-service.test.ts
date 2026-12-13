import { describe, expect, it } from 'vitest';
import { InMemoryBookingRepository } from '../../test/support/fakes/in-memory-booking-repository.js';
import { InMemoryEventRepository } from '../../test/support/fakes/in-memory-event-repository.js';
import { BusinessRuleError, ForbiddenError, NotFoundError } from '../shared/errors.js';
import { BookingService } from './booking-service.js';

const NOW = new Date('2027-01-01T12:00:00Z');
const USER_ID = 'user-1';

async function setup() {
  const events = new InMemoryEventRepository();
  const bookings = new InMemoryBookingRepository(events);
  const service = new BookingService(events, bookings, () => NOW);
  const event = await events.create({
    eventCode: 'JAZZ-2027',
    name: 'Jazz Night',
    venue: 'Blue Note Hall',
    category: 'concert',
    dateTime: new Date('2027-06-01T19:00:00Z'),
    ticketPrice: 2500,
    seatsAvailable: 120,
  });
  const seatsLeft = async () => (await events.findById(event.id))?.seatsAvailable;
  return { events, bookings, service, event, seatsLeft };
}

describe('BookingService.book', () => {
  it('stores a confirmed booking priced at the current ticket price and takes the seats', async () => {
    const { bookings, service, event, seatsLeft } = await setup();

    const booking = await service.book(USER_ID, event.id, 3);

    expect(booking).toEqual({
      id: expect.any(String),
      userId: USER_ID,
      eventId: event.id,
      tickets: 3,
      totalPrice: 7500,
      bookedAt: NOW,
      status: 'CONFIRMED',
    });
    expect(bookings.all()).toEqual([booking]);
    expect(await seatsLeft()).toBe(117);
  });

  it('rejects an unknown event with NotFoundError', async () => {
    const { bookings, service } = await setup();

    const attempt = service.book(USER_ID, '00000000-0000-4000-8000-000000000000', 1);

    await expect(attempt).rejects.toBeInstanceOf(NotFoundError);
    await expect(attempt).rejects.toThrow('Event not found');
    expect(bookings.all()).toEqual([]);
  });

  it.each([
    ['has already started', '2026-12-31T19:00:00Z'],
    ['starts exactly now', '2027-01-01T12:00:00Z'],
  ])('rejects an event that %s with BusinessRuleError and keeps the seats', async (_label, iso) => {
    const { events, bookings, service, event, seatsLeft } = await setup();
    events.save({ ...event, dateTime: new Date(iso) });

    const attempt = service.book(USER_ID, event.id, 1);

    await expect(attempt).rejects.toBeInstanceOf(BusinessRuleError);
    await expect(attempt).rejects.toThrow('This event has already started');
    expect(bookings.all()).toEqual([]);
    expect(await seatsLeft()).toBe(120);
  });

  it.each([
    [2, 'Only 2 seats are available'],
    [1, 'Only 1 seat is available'],
  ])('rejects more tickets than the %i seat(s) left, saying what is left', async (left, message) => {
    const { events, bookings, service, event, seatsLeft } = await setup();
    events.save({ ...event, seatsAvailable: left });

    const attempt = service.book(USER_ID, event.id, 3);

    await expect(attempt).rejects.toBeInstanceOf(BusinessRuleError);
    await expect(attempt).rejects.toThrow(message);
    expect(bookings.all()).toEqual([]);
    expect(await seatsLeft()).toBe(left);
  });

  it('allows booking exactly the seats that are left', async () => {
    const { events, service, event, seatsLeft } = await setup();
    events.save({ ...event, seatsAvailable: 2 });

    await service.book(USER_ID, event.id, 2);

    expect(await seatsLeft()).toBe(0);
  });

  it('says the event is sold out when no seats are left', async () => {
    const { events, service, event } = await setup();
    events.save({ ...event, seatsAvailable: 0 });

    await expect(service.book(USER_ID, event.id, 1)).rejects.toThrow('This event is sold out');
  });
});

describe('BookingService.listMine', () => {
  it("returns only the caller's bookings, newest first, with the event and whether each can be cancelled", async () => {
    const { events, bookings, service, event } = await setup();
    const past = await events.create({
      ...event,
      eventCode: 'PAST-2026',
      name: 'Last Year Gala',
      dateTime: new Date('2026-12-31T19:00:00Z'),
    });
    // Booked back when the event was still ahead, straight through the repository.
    const pastBooking = await bookings.bookSeats({
      userId: USER_ID,
      eventId: past.id,
      tickets: 1,
      bookedAt: new Date('2026-12-01T10:00:00Z'),
    });
    const upcoming = await service.book(USER_ID, event.id, 2);
    const cancelled = await bookings.bookSeats({
      userId: USER_ID,
      eventId: event.id,
      tickets: 1,
      bookedAt: new Date('2026-12-15T10:00:00Z'),
    });
    bookings.save({ ...cancelled, status: 'CANCELLED' });
    await service.book('someone-else', event.id, 1);

    const mine = await service.listMine(USER_ID);

    const summary = (e: typeof event) => ({
      id: e.id,
      eventCode: e.eventCode,
      name: e.name,
      venue: e.venue,
      category: e.category,
      dateTime: e.dateTime,
    });
    expect(mine).toEqual([
      { ...upcoming, event: summary(event), cancellable: true },
      { ...cancelled, status: 'CANCELLED', event: summary(event), cancellable: false },
      { ...pastBooking, event: summary(past), cancellable: false },
    ]);
  });

  it('returns an empty list for a user with no bookings', async () => {
    const { service } = await setup();

    expect(await service.listMine(USER_ID)).toEqual([]);
  });
});

describe('BookingService.cancel', () => {
  async function setupWithBooking() {
    const context = await setup();
    const booking = await context.service.book(USER_ID, context.event.id, 3);
    return { ...context, booking };
  }

  it('marks the owner\'s booking cancelled and returns its tickets to the event', async () => {
    const { bookings, service, booking, seatsLeft } = await setupWithBooking();
    expect(await seatsLeft()).toBe(117);

    const cancelled = await service.cancel(USER_ID, booking.id);

    expect(cancelled).toEqual({ ...booking, status: 'CANCELLED' });
    expect(bookings.all()).toEqual([cancelled]);
    expect(await seatsLeft()).toBe(120);
  });

  it('rejects an unknown booking with NotFoundError', async () => {
    const { service } = await setup();

    const attempt = service.cancel(USER_ID, 'no-such-booking');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundError);
    await expect(attempt).rejects.toThrow('Booking not found');
  });

  it("refuses someone else's booking with ForbiddenError and changes nothing", async () => {
    const { bookings, service, booking, seatsLeft } = await setupWithBooking();

    const attempt = service.cancel('someone-else', booking.id);

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenError);
    await expect(attempt).rejects.toThrow('You can only cancel your own bookings');
    expect(bookings.all()).toEqual([booking]);
    expect(await seatsLeft()).toBe(117);
  });

  it('refuses a booking that is already cancelled, so seats are never returned twice', async () => {
    const { service, booking, seatsLeft } = await setupWithBooking();
    await service.cancel(USER_ID, booking.id);

    const attempt = service.cancel(USER_ID, booking.id);

    await expect(attempt).rejects.toBeInstanceOf(BusinessRuleError);
    await expect(attempt).rejects.toThrow('This booking is already cancelled');
    expect(await seatsLeft()).toBe(120);
  });

  it.each([
    ['has started', '2027-01-01T11:00:00Z'],
    ['starts right now', NOW.toISOString()],
  ])('refuses once the event %s and changes nothing', async (_case, dateTime) => {
    const { events, bookings, service, booking, event, seatsLeft } = await setupWithBooking();
    events.save({ ...event, seatsAvailable: 117, dateTime: new Date(dateTime) });

    const attempt = service.cancel(USER_ID, booking.id);

    await expect(attempt).rejects.toBeInstanceOf(BusinessRuleError);
    await expect(attempt).rejects.toThrow('This event has already started');
    expect(bookings.all()).toEqual([booking]);
    expect(await seatsLeft()).toBe(117);
  });
});
