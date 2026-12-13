import { jwtVerify } from 'jose';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, TEST_JWT_SECRET } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';

describe('POST /api/auth/login', () => {
  const app = buildTestApp();
  const asha = { name: 'Asha Rao', email: 'asha@example.com', password: 'correct-horse' };

  beforeEach(async () => {
    await resetDatabase();
    await request(app).post('/api/auth/register').send(asha);
  });
  afterAll(() => testPrisma.$disconnect());

  it('responds 200 with the user and a signed JWT for them that expires in one hour', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: asha.password });

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
      createdAt: expect.any(String),
    });

    const { payload } = await jwtVerify(
      response.body.token,
      new TextEncoder().encode(TEST_JWT_SECRET),
      { algorithms: ['HS256'] },
    );
    expect(payload.sub).toBe(response.body.user.id);
    expect(payload.role).toBe('USER');
    expect(payload.exp! - payload.iat!).toBe(60 * 60);
  });

  it('responds 401 with the same body for an unknown email and a wrong password', async () => {
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: asha.password });
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: 'wrong-password' });

    const expectedBody = {
      error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' },
    };
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(expectedBody);
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body).toEqual(expectedBody);
  });
});
