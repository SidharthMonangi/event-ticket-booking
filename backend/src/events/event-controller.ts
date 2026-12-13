import type { Request, Response } from 'express';
import { parseBody, parseQuery } from '../shared/http/validate.js';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './event-schemas.js';
import type { EventService } from './event-service.js';

/** HTTP adapter for events: validates requests, calls the service, shapes responses. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = parseBody(createEventSchema, req.body);
    const event = await this.eventService.create(input);
    res.status(201).json({ event });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const input = parseBody(updateEventSchema, req.body);
    const event = await this.eventService.update(String(req.params.id), input);
    res.json({ event });
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { seats } = parseBody(addSeatsSchema, req.body);
    const event = await this.eventService.addSeats(String(req.params.id), seats);
    res.json({ event });
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.eventService.delete(String(req.params.id));
    res.status(204).end();
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcoming();
    res.json({ events });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const criteria = parseQuery(searchEventsSchema, req.query);
    const events = await this.eventService.search(criteria);
    res.json({ events });
  };
}
