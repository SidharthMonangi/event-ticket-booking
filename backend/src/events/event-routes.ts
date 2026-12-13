import { Router } from 'express';
import { authenticate } from '../auth/authenticate.js';
import { requireRole } from '../auth/require-role.js';
import type { TokenService } from '../auth/token-service.js';
import { EventController } from './event-controller.js';
import type { EventService } from './event-service.js';

export function createEventRouter(eventService: EventService, tokenService: TokenService): Router {
  const controller = new EventController(eventService);
  const router = Router();

  // Every events route needs a signed-in caller; writes additionally need an admin.
  router.use(authenticate(tokenService));
  router.get('/', controller.listUpcoming);
  router.get('/search', controller.search);
  router.post('/', requireRole('ADMIN'), controller.create);
  router.put('/:id', requireRole('ADMIN'), controller.update);
  router.delete('/:id', requireRole('ADMIN'), controller.delete);
  router.post('/:id/add-seats', requireRole('ADMIN'), controller.addSeats);

  return router;
}
