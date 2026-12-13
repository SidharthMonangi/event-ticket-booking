import { systemClock, type Clock } from '../shared/clock.js';
import { ConflictError } from '../shared/errors.js';
import type { Event, NewEvent } from './event.js';
import type { EventRepository } from './event-repository.js';

export type CreateEventInput = NewEvent;

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async create(input: CreateEventInput): Promise<Event> {
    const eventCode = input.eventCode.trim().toUpperCase();
    if (await this.events.findByEventCode(eventCode)) {
      throw new ConflictError('Event code is already in use');
    }
    return this.events.create({ ...input, eventCode });
  }
}
