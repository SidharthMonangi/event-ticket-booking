import type { NextFunction, Request, Response } from 'express';

/** Maps errors to the API's JSON error shape. Must be registered last. */
export function errorHandler(error: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (isMalformedJsonError(error)) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON' },
    });
    return;
  }
  next(error);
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
