import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../support/build-test-app.js';

describe('GET /api/health', () => {
  it('responds 200 with status ok', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
