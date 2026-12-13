import { Router } from 'express';
import { EventController } from './event-controller.js';
import type { EventService } from './event-service.js';

export function createEventRouter(eventService: EventService): Router {
  const controller = new EventController(eventService);
  const router = Router();

  router.post('/', controller.create);

  return router;
}
