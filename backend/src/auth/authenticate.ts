import type { RequestHandler } from 'express';
import type { TokenClaims, TokenService } from './token-service.js';

// Express's own typings are extended this way: add the field to its global Request interface.
declare global {
  namespace Express {
    interface Request {
      /** Set by `authenticate`: who is calling. Absent on routes without the guard. */
      auth?: TokenClaims;
    }
  }
}

/** Requires a valid `Authorization: Bearer <token>` header and attaches its claims as `req.auth`. */
export function authenticate(_tokenService: TokenService): RequestHandler {
  return () => {
    throw new Error('Not implemented');
  };
}
