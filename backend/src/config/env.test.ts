import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const validSource = {
  NODE_ENV: 'production',
  PORT: '8080',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  CORS_ORIGIN: 'http://localhost:5173',
  JWT_SECRET: 'a-test-secret-that-is-at-least-32-chars',
};

describe('loadEnv', () => {
  it('returns typed config, coercing PORT from string to number', () => {
    expect(loadEnv(validSource)).toEqual({
      NODE_ENV: 'production',
      PORT: 8080,
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
      CORS_ORIGIN: 'http://localhost:5173',
      JWT_SECRET: 'a-test-secret-that-is-at-least-32-chars',
    });
  });

  it('defaults NODE_ENV to development and PORT to 4000 when they are absent', () => {
    const { NODE_ENV: _nodeEnv, PORT: _port, ...required } = validSource;

    const env = loadEnv(required);

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4000);
  });

  it.each([
    ['DATABASE_URL is missing', { DATABASE_URL: undefined }, 'DATABASE_URL'],
    ['DATABASE_URL is not a Postgres URL', { DATABASE_URL: 'mysql://localhost/db' }, 'DATABASE_URL'],
    ['CORS_ORIGIN is not a URL', { CORS_ORIGIN: 'not-a-url' }, 'CORS_ORIGIN'],
    ['PORT is not a number', { PORT: 'abc' }, 'PORT'],
    ['NODE_ENV is unknown', { NODE_ENV: 'staging' }, 'NODE_ENV'],
    ['JWT_SECRET is missing', { JWT_SECRET: undefined }, 'JWT_SECRET'],
    ['JWT_SECRET is shorter than 32 characters', { JWT_SECRET: 'too-short' }, 'JWT_SECRET'],
  ])('throws an error naming the variable when %s', (_case, override, variable) => {
    expect(() => loadEnv({ ...validSource, ...override })).toThrow(
      new RegExp(`Invalid environment configuration[\\s\\S]*${variable}`),
    );
  });
});
