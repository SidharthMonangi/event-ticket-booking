import type { RequestHandler } from 'express';
import type { Role } from './user.js';

/** Allows the request on only if `authenticate` ran first and the caller has `role`. */
export function requireRole(_role: Role): RequestHandler {
  return () => {
    throw new Error('Not implemented');
  };
}
