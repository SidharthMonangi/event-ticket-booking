import type { Event, EventChanges, EventSearchCriteria, NewEvent } from './event.js';

/** Persistence port for events; the service depends on this, never on Prisma. */
export interface EventRepository {
  findById(id: string): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  create(event: NewEvent): Promise<Event>;
  /** Replaces the editable fields of an existing event and returns it. */
  update(id: string, changes: EventChanges): Promise<Event>;
  delete(id: string): Promise<void>;
  /** Adds seats in one atomic increment (safe alongside concurrent bookings); returns the event. */
  addSeats(id: string, seats: number): Promise<Event>;
  /** Events starting strictly after `instant`, soonest first. */
  findStartingAfter(instant: Date): Promise<Event[]>;
  /** Events starting strictly after `instant` that match every given criterion, soonest first. */
  search(criteria: EventSearchCriteria, instant: Date): Promise<Event[]>;
}
