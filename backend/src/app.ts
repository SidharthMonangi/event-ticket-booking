import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { createAuthRouter } from './auth/auth-routes.js';
import type { AuthService } from './auth/auth-service.js';
import { errorHandler } from './shared/http/error-handler.js';
import { notFoundHandler } from './shared/http/not-found-handler.js';

export interface AppDependencies {
  corsOrigin: string;
  authService: AuthService;
}

/**
 * Builds the Express application without starting a server.
 * Tests drive it in-process with Supertest; server.ts supplies real dependencies and listens.
 */
export function createApp({ corsOrigin, authService }: AppDependencies): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', createAuthRouter(authService));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
