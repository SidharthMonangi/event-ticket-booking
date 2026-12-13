import type { NextFunction, Request, Response } from 'express';
import { AuthenticationError, ConflictError, ValidationError } from '../errors.js';
import { sendError } from './error-response.js';

/**
 * Maps errors to the API's JSON error shape. Must be registered last.
 * Express recognises error middleware by its four parameters, so `_next` stays even though unused.
 */
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof ValidationError) {
    sendError(res, 400, 'VALIDATION_ERROR', error.message, error.details);
    return;
  }

  if (error instanceof AuthenticationError) {
    sendError(res, 401, 'UNAUTHORIZED', error.message);
    return;
  }

  if (error instanceof ConflictError) {
    sendError(res, 409, 'CONFLICT', error.message);
    return;
  }

  if (isMalformedJsonError(error)) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Request body is not valid JSON');
    return;
  }

  // Unknown errors are logged in full on the server but never described to the client.
  console.error(error);
  sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong');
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
