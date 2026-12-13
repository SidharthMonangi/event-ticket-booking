import type { NextFunction, Request, Response } from 'express';
import {
  AuthenticationError,
  BusinessRuleError,
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors.js';
import { sendError, type ErrorCode } from './error-response.js';

type DomainErrorClass = abstract new (...args: never[]) => DomainError;

/** Each domain error's HTTP status and code. Adding an error class means adding one row here. */
const DOMAIN_ERROR_RESPONSES: ReadonlyArray<[DomainErrorClass, number, ErrorCode]> = [
  [ValidationError, 400, 'VALIDATION_ERROR'],
  [AuthenticationError, 401, 'UNAUTHORIZED'],
  [ForbiddenError, 403, 'FORBIDDEN'],
  [NotFoundError, 404, 'NOT_FOUND'],
  [ConflictError, 409, 'CONFLICT'],
  [BusinessRuleError, 422, 'BUSINESS_RULE_VIOLATION'],
];

/**
 * Maps errors to the API's JSON error shape. Must be registered last.
 * Express recognises error middleware by its four parameters, so `_next` stays even though unused.
 */
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof DomainError) {
    const mapping = DOMAIN_ERROR_RESPONSES.find(([errorClass]) => error instanceof errorClass);
    if (mapping) {
      const [, status, code] = mapping;
      const details = error instanceof ValidationError ? error.details : undefined;
      sendError(res, status, code, error.message, details);
      return;
    }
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
