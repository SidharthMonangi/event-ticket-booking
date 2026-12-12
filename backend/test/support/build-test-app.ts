import type { Express } from 'express';
import { createApp, type AppDependencies } from '../../src/app.js';

const defaultTestDependencies: AppDependencies = {
  corsOrigin: 'http://localhost:5173',
};

/** Single place where tests assemble the app, so new dependencies are added here only. */
export function buildTestApp(overrides: Partial<AppDependencies> = {}): Express {
  return createApp({ ...defaultTestDependencies, ...overrides });
}
