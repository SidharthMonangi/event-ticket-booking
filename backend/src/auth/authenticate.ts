import type { Request, RequestHandler } from 'express';
import { AuthenticationError } from '../shared/errors.js';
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

/** Message for a request that carries no usable credentials at all. */
export const AUTHENTICATION_REQUIRED = 'Authentication required';

/** Requires a valid `Authorization: Bearer <token>` header and attaches its claims as `req.auth`. */
export function authenticate(tokenService: TokenService): RequestHandler {
  return async (req, _res, next) => {
    const match = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '');
    if (!match?.[1]) throw new AuthenticationError(AUTHENTICATION_REQUIRED);

    req.auth = await tokenService.verify(match[1]);
    next();
  };
}

/** The verified caller of a route behind `authenticate`. Fails closed if the guard is missing. */
export function currentCaller(req: Request): TokenClaims {
  if (!req.auth) throw new AuthenticationError(AUTHENTICATION_REQUIRED);
  return req.auth;
}
