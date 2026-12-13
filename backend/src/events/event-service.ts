import type { Event, NewEvent } from './event.js';
import type { EventRepository } from './event-repository.js';

export type CreateEventInput = NewEvent;

export class EventService {
  constructor(private readonly events: EventRepository) {}

  async create(input: CreateEventInput): Promise<Event> {
    return this.events.create({ ...input, eventCode: input.eventCode.trim().toUpperCase() });
  }
}
