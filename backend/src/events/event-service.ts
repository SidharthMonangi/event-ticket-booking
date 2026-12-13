import type { Event, NewEvent } from './event.js';
import type { EventRepository } from './event-repository.js';

export type CreateEventInput = NewEvent;

export class EventService {
  constructor(private readonly events: EventRepository) {}

  async create(_input: CreateEventInput): Promise<Event> {
    throw new Error('Not implemented');
  }
}
