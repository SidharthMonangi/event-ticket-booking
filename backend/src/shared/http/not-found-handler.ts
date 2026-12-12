import type { Request, Response } from 'express';
import { sendError } from './error-response.js';

/** Catch-all for requests that matched no route. Must be registered after every router. */
export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`);
}
