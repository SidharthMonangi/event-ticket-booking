import { systemClock, type Clock } from '../shared/clock.js';
import { BusinessRuleError, ConflictError, NotFoundError } from '../shared/errors.js';
import {
  normalizeEventCode,
  type Event,
  type EventChanges,
  type EventSearchCriteria,
  type NewEvent,
} from './event.js';
import type { EventRepository } from './event-repository.js';

export type CreateEventInput = NewEvent;
export type UpdateEventInput = EventChanges;

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async create(input: CreateEventInput): Promise<Event> {
    this.assertInFuture(input.dateTime);

    const eventCode = normalizeEventCode(input.eventCode);
    if (await this.events.findByEventCode(eventCode)) {
      throw new ConflictError('Event code is already in use');
    }
    return this.events.create({ ...input, eventCode });
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.findExisting(id);

    // Only a new date must be in the future, so a started event can still have typos fixed.
    const dateChanged = input.dateTime.getTime() !== existing.dateTime.getTime();
    if (dateChanged) this.assertInFuture(input.dateTime);

    const eventCode = normalizeEventCode(input.eventCode);
    const holder = await this.events.findByEventCode(eventCode);
    if (holder && holder.id !== id) {
      throw new ConflictError('Event code is already in use');
    }
    return this.events.update(id, { ...input, eventCode });
  }

  async delete(id: string): Promise<void> {
    await this.findExisting(id);
    await this.events.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    await this.findExisting(id);
    return this.events.addSeats(id, seats);
  }

  private async findExisting(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }

  private assertInFuture(dateTime: Date): void {
    if (dateTime.getTime() <= this.clock().getTime()) {
      throw new BusinessRuleError('Event date and time must be in the future');
    }
  }

  /** Events that have not started yet, soonest first; sold-out events are included. */
  async listUpcoming(): Promise<Event[]> {
    return this.events.findStartingAfter(this.clock());
  }

  /** Searches upcoming events only (the agreed scope), soonest first. */
  async search(criteria: EventSearchCriteria): Promise<Event[]> {
    return this.events.search(criteria, this.clock());
  }
}
