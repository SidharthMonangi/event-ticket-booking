import { randomUUID } from 'node:crypto';
import type { Event, NewEvent } from '../../../src/events/event.js';
import type { EventRepository } from '../../../src/events/event-repository.js';

/** Test double for EventRepository: same contract, stored in a Map, no database. */
export class InMemoryEventRepository implements EventRepository {
  private readonly eventsById = new Map<string, Event>();

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return [...this.eventsById.values()].find((event) => event.eventCode === eventCode) ?? null;
  }

  async create(newEvent: NewEvent): Promise<Event> {
    const event: Event = { ...newEvent, id: randomUUID() };
    this.eventsById.set(event.id, event);
    return event;
  }

  /** Test helper: everything stored. */
  all(): Event[] {
    return [...this.eventsById.values()];
  }
}
