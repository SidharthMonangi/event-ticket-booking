import type { Response } from 'express';

/** Machine-readable error codes; clients branch on these, never on message text. */
export type ErrorCode = 'VALIDATION_ERROR' | 'NOT_FOUND' | 'INTERNAL_ERROR';

/** The single JSON error shape every failing API response uses. */
export interface ErrorResponseBody {
  error: { code: ErrorCode; message: string };
}

export function sendError(res: Response, status: number, code: ErrorCode, message: string): void {
  const body: ErrorResponseBody = { error: { code, message } };
  res.status(status).json(body);
}
