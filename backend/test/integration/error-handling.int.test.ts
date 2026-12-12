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
});
