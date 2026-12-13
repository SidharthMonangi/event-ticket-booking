import type { Event, NewEvent } from './event.js';

/** Persistence port for events; the service depends on this, never on Prisma. */
export interface EventRepository {
  create(event: NewEvent): Promise<Event>;
}
