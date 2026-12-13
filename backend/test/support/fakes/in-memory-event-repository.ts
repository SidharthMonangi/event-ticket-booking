import { randomUUID } from 'node:crypto';
import type {
  Event,
  EventChanges,
  EventSearchCriteria,
  NewEvent,
} from '../../../src/events/event.js';
import type { EventRepository } from '../../../src/events/event-repository.js';

/** Test double for EventRepository: same contract, stored in a Map, no database. */
export class InMemoryEventRepository implements EventRepository {
  private readonly eventsById = new Map<string, Event>();

  async findById(id: string): Promise<Event | null> {
    return this.eventsById.get(id) ?? null;
  }

  async update(id: string, changes: EventChanges): Promise<Event> {
    const existing = this.eventsById.get(id);
    if (!existing) throw new Error(`Fake has no event ${id}`);
    const updated: Event = { ...existing, ...changes };
    this.eventsById.set(id, updated);
    return updated;
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const existing = this.eventsById.get(id);
    if (!existing) throw new Error(`Fake has no event ${id}`);
    const updated: Event = { ...existing, seatsAvailable: existing.seatsAvailable + seats };
    this.eventsById.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.eventsById.delete(id);
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return [...this.eventsById.values()].find((event) => event.eventCode === eventCode) ?? null;
  }

  async create(newEvent: NewEvent): Promise<Event> {
    const event: Event = { ...newEvent, id: randomUUID() };
    this.eventsById.set(event.id, event);
    return event;
  }

  async findStartingAfter(instant: Date): Promise<Event[]> {
    return [...this.eventsById.values()]
      .filter((event) => event.dateTime.getTime() > instant.getTime())
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
  }

  async search(criteria: EventSearchCriteria, instant: Date): Promise<Event[]> {
    const contains = (value: string, part?: string) =>
      part === undefined || value.toLowerCase().includes(part.toLowerCase());
    return (await this.findStartingAfter(instant)).filter(
      (event) =>
        contains(event.name, criteria.name) &&
        contains(event.venue, criteria.venue) &&
        (criteria.category === undefined || event.category === criteria.category) &&
        (criteria.from === undefined || event.dateTime.getTime() >= criteria.from.getTime()) &&
        (criteria.to === undefined || event.dateTime.getTime() <= criteria.to.getTime()) &&
        (criteria.minPrice === undefined || event.ticketPrice >= criteria.minPrice) &&
        (criteria.maxPrice === undefined || event.ticketPrice <= criteria.maxPrice),
    );
  }

  /** Test helper: overwrite a stored event, e.g. its seats, as other fakes or a test need. */
  save(event: Event): void {
    this.eventsById.set(event.id, event);
  }

  /** Test helper: everything stored. */
  all(): Event[] {
    return [...this.eventsById.values()];
  }
}
