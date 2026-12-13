import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { createAuthRouter } from './auth/auth-routes.js';
import type { AuthService } from './auth/auth-service.js';
import type { TokenService } from './auth/token-service.js';
import { createBookingRouter } from './bookings/booking-routes.js';
import type { BookingService } from './bookings/booking-service.js';
import { createEventRouter } from './events/event-routes.js';
import type { EventService } from './events/event-service.js';
import { errorHandler } from './shared/http/error-handler.js';
import { notFoundHandler } from './shared/http/not-found-handler.js';

export interface AppDependencies {
  corsOrigin: string;
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
  tokenService: TokenService;
}

/**
 * Builds the Express application without starting a server.
 * Tests drive it in-process with Supertest; server.ts supplies real dependencies and listens.
 */
export function createApp({
  corsOrigin,
  authService,
  eventService,
  bookingService,
  tokenService,
}: AppDependencies): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', createAuthRouter(authService));
  // Booking routes live under /api/events/:id/... and /api/bookings, so mount them first at /api.
  app.use('/api', createBookingRouter(bookingService, tokenService));
  app.use('/api/events', createEventRouter(eventService, tokenService));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
