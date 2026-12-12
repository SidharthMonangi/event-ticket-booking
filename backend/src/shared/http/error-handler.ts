import type { NextFunction, Request, Response } from 'express';

/**
 * Maps errors to the API's JSON error shape. Must be registered last.
 * Express recognises error middleware by its four parameters, so `_next` stays even though unused.
 */
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (isMalformedJsonError(error)) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON' },
    });
    return;
  }

  // Unknown errors are logged in full on the server but never described to the client.
  console.error(error);
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
}

/** express.json() (body-parser) tags JSON syntax errors with this type. */
function isMalformedJsonError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  );
}
