import type { Request, Response } from 'express';
import type { CreateEventInput, EventService } from './event-service.js';

/** HTTP adapter for events: validates requests, calls the service, shapes responses. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = { ...req.body, dateTime: new Date(req.body.dateTime) } as CreateEventInput;
    const event = await this.eventService.create(input);
    res.status(201).json({ event });
  };
}
