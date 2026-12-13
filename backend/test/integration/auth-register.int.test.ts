import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from '../support/build-test-app.js';
import { resetDatabase, testPrisma } from '../support/database.js';

describe('POST /api/auth/register', () => {
  const app = buildTestApp();

  beforeEach(resetDatabase);
  afterAll(() => testPrisma.$disconnect());

  it('creates the user and responds 201 with it, never exposing the password hash', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha Rao', email: 'asha@example.com', password: 'correct-horse' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'USER',
        createdAt: expect.any(String),
      },
    });

    const rows = await testPrisma.$queryRaw<{ email: string; password_hash: string }[]>`
      SELECT email, password_hash FROM users`;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.password_hash).toMatch(/^\$2[aby]\$/); // a real bcrypt hash, not the plain password
  });

  const validBody = { name: 'Asha Rao', email: 'asha@example.com', password: 'correct-horse' };

  it.each([
    ['the email is not an email address', { email: 'not-an-email' }, 'email'],
    ['the password is shorter than 8 characters', { password: 'short' }, 'password'],
    ['the name is missing', { name: undefined }, 'name'],
    ['the name is blank', { name: '   ' }, 'name'],
    ['a role is supplied (users cannot make themselves admin)', { role: 'ADMIN' }, 'role'],
  ])('responds 400 and creates no user when %s', async (_case, override, invalidField) => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, ...override });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toContainEqual(
      expect.objectContaining({ path: invalidField }),
    );
    expect(await testPrisma.user.count()).toBe(0);
  });
});
