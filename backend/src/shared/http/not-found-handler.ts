import type { Request, Response } from 'express';

/** Catch-all for requests that matched no route. Must be registered after every router. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` },
  });
}
