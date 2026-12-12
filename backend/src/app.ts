import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { errorHandler } from './shared/http/error-handler.js';
import { notFoundHandler } from './shared/http/not-found-handler.js';

export interface AppDependencies {
  corsOrigin: string;
}

/**
 * Builds the Express application without starting a server.
 * Tests drive it in-process with Supertest; server.ts supplies real dependencies and listens.
 */
export function createApp({ corsOrigin }: AppDependencies): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
