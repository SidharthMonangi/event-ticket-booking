import type { Request, Response } from 'express';
import { parseBody } from '../shared/http/validate.js';
import { createEventSchema } from './event-schemas.js';
import type { EventService } from './event-service.js';

/** HTTP adapter for events: validates requests, calls the service, shapes responses. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = parseBody(createEventSchema, req.body);
    const event = await this.eventService.create(input);
    res.status(201).json({ event });
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcoming();
    res.json({ events });
  };
}
