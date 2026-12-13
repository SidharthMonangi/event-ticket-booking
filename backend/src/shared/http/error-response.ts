import type { Response } from 'express';
import type { ValidationIssue } from '../errors.js';

/** Machine-readable error codes; clients branch on these, never on message text. */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'BUSINESS_RULE_VIOLATION'
  | 'INTERNAL_ERROR';

/** The single JSON error shape every failing API response uses. */
export interface ErrorResponseBody {
  error: { code: ErrorCode; message: string; details?: ValidationIssue[] };
}

export function sendError(
  res: Response,
  status: number,
  code: ErrorCode,
  message: string,
  details?: ValidationIssue[],
): void {
  const body: ErrorResponseBody = { error: { code, message, ...(details && { details }) } };
  res.status(status).json(body);
}
