import type { Event, NewEvent } from './event.js';

/** Persistence port for events; the service depends on this, never on Prisma. */
export interface EventRepository {
  findByEventCode(eventCode: string): Promise<Event | null>;
  create(event: NewEvent): Promise<Event>;
  /** Events starting strictly after `instant`, soonest first. */
  findStartingAfter(instant: Date): Promise<Event[]>;
}
