import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../shared/http/error-handler.js';
import { authenticate } from './authenticate.js';
import { JwtTokenService } from './jwt-token-service.js';

const SECRET = 'unit-test-secret-of-at-least-32-characters';

/** A one-route app with the real token service and error handler, so the guard is tested as wired. */
function buildGuardedApp() {
  const tokens = new JwtTokenService(SECRET);
  const app = express();
  app.get('/protected', authenticate(tokens), (req, res) => {
    res.json({ auth: req.auth });
  });
  app.use(errorHandler);
  return { app, tokens };
}

describe('authenticate', () => {
  const authenticationRequired = {
    error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
  };

  it.each([
    ['there is no Authorization header', undefined],
    ['the scheme is not Bearer', 'Basic dXNlcjpwYXNz'],
    ['the Bearer token is missing', 'Bearer '],
  ])('responds 401 when %s', async (_case, header) => {
    const { app } = buildGuardedApp();

    const req = request(app).get('/protected');
    const response = await (header === undefined ? req : req.set('Authorization', header));

    expect(response.status).toBe(401);
    expect(response.body).toEqual(authenticationRequired);
  });
});
