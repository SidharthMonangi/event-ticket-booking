import type { Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorHandler } from './error-handler.js';

/** Records what the handler sends, mimicking Express's chainable response API. */
function fakeResponse() {
  return {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
}

describe('errorHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('responds 500 with a generic message, hiding internal details, for an unexpected error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = fakeResponse();
    const next = vi.fn();

    errorHandler(new Error('connection refused at 10.0.0.5'), {} as Request, res as unknown as Response, next);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('logs the unexpected error server-side so it is not silently swallowed', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('connection refused at 10.0.0.5');

    errorHandler(error, {} as Request, fakeResponse() as unknown as Response, vi.fn());

    expect(logError).toHaveBeenCalledWith(error);
  });
});
