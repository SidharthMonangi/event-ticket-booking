import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../shared/http/error-handler.js';
import { authenticate } from './authenticate.js';
import { JwtTokenService } from './jwt-token-service.js';
import { requireRole } from './require-role.js';

const SECRET = 'unit-test-secret-of-at-least-32-characters';

function buildGuardedApp() {
  const tokens = new JwtTokenService(SECRET);
  const app = express();
  app.get('/admin-only', authenticate(tokens), requireRole('ADMIN'), (_req, res) => {
    res.json({ ok: true });
  });
  // Mis-wired on purpose: requireRole without authenticate must fail closed.
  app.get('/missing-authenticate', requireRole('ADMIN'), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return { app, tokens };
}

describe('requireRole', () => {
  it('responds 403 FORBIDDEN when the caller does not have the role', async () => {
    const { app, tokens } = buildGuardedApp();
    const token = await tokens.issue({ id: 'user-123', role: 'USER' });

    const response = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'You do not have permission to do this' },
    });
  });

  it('lets the request through when the caller has the role', async () => {
    const { app, tokens } = buildGuardedApp();
    const token = await tokens.issue({ id: 'admin-1', role: 'ADMIN' });

    const response = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });

  it('responds 401 when used without authenticate, rather than letting the request through', async () => {
    const { app } = buildGuardedApp();

    const response = await request(app).get('/missing-authenticate');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
