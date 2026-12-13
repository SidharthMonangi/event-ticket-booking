import type { RequestHandler } from 'express';
import { ForbiddenError } from '../shared/errors.js';
import { currentCaller } from './authenticate.js';
import type { Role } from './user.js';

/** Allows the request on only if `authenticate` ran first and the caller has `role`. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    // currentCaller fails closed: a route wired without authenticate must not become public.
    if (currentCaller(req).role !== role) {
      throw new ForbiddenError('You do not have permission to do this');
    }
    next();
  };
}
