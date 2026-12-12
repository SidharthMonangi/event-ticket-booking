import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../support/build-test-app.js';

describe('error handling', () => {
  const app = buildTestApp();

  it('responds 404 with a JSON error for an unknown route', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route GET /api/does-not-exist not found' },
    });
  });

  it('responds 400 with a JSON error, and no stack trace, for a malformed JSON body', async () => {
    // Body parsing runs before routing, so any path exercises it.
    const response = await request(app)
      .post('/api/any-route')
      .set('Content-Type', 'application/json')
      .send('{"tickets": ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON' },
    });
  });
});
