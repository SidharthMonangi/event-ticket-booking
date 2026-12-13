import type { RequestHandler } from 'express';
import { AuthenticationError, ForbiddenError } from '../shared/errors.js';
import type { Role } from './user.js';

/** Allows the request on only if `authenticate` ran first and the caller has `role`. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    // Fail closed: a route wired without authenticate must not become public.
    if (!req.auth) throw new AuthenticationError('Authentication required');
    if (req.auth.role !== role) throw new ForbiddenError('You do not have permission to do this');
    next();
  };
}
