import { Router } from 'express';
import { authenticate } from '../auth/authenticate.js';
import type { TokenService } from '../auth/token-service.js';
import { BookingController } from './booking-controller.js';
import type { BookingService } from './booking-service.js';

/**
 * Booking routes, mounted at /api. Guards are attached per route (not router.use) because this
 * router sees every /api request on its way to the others.
 */
export function createBookingRouter(bookingService: BookingService, tokenService: TokenService): Router {
  const controller = new BookingController(bookingService);
  const router = Router();
  const signedIn = authenticate(tokenService);

  router.post('/events/:id/book', signedIn, controller.book);
  router.get('/bookings/me', signedIn, controller.listMine);
  router.post('/bookings/:id/cancel', signedIn, controller.cancel);

  return router;
}
