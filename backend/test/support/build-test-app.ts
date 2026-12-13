import type { Express } from 'express';
import { createApp, type AppDependencies } from '../../src/app.js';
import { AuthService } from '../../src/auth/auth-service.js';
import { BcryptPasswordHasher } from '../../src/auth/bcrypt-password-hasher.js';
import { JwtTokenService } from '../../src/auth/jwt-token-service.js';
import { PrismaUserRepository } from '../../src/auth/prisma-user-repository.js';
import { BookingService } from '../../src/bookings/booking-service.js';
import { PrismaBookingRepository } from '../../src/bookings/prisma-booking-repository.js';
import { EventService } from '../../src/events/event-service.js';
import { PrismaEventRepository } from '../../src/events/prisma-event-repository.js';
import { testPrisma } from './database.js';

/** Lowest bcrypt cost: real hashing, but fast enough for a test suite. */
const TEST_BCRYPT_COST = 4;

/** The JWT secret from .env.test, which Vitest loads into process.env. */
export const TEST_JWT_SECRET = requireEnv('JWT_SECRET');

/** Single place where tests assemble the app with real adapters against the test database. */
export function buildTestApp(overrides: Partial<AppDependencies> = {}): Express {
  const tokenService = new JwtTokenService(TEST_JWT_SECRET);
  const eventRepository = new PrismaEventRepository(testPrisma);
  const defaults: AppDependencies = {
    corsOrigin: 'http://localhost:5173',
    authService: new AuthService(
      new PrismaUserRepository(testPrisma),
      new BcryptPasswordHasher(TEST_BCRYPT_COST),
      tokenService,
    ),
    eventService: new EventService(eventRepository),
    bookingService: new BookingService(eventRepository, new PrismaBookingRepository(testPrisma)),
    tokenService,
  };
  return createApp({ ...defaults, ...overrides });
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set for tests (see backend/.env.test)`);
  return value;
}
