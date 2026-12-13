import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../test/server';
import { apiRequest } from './client';

describe('apiRequest', () => {
  it('sends a JSON body with the bearer token and returns the parsed response', async () => {
    let received: { auth: string | null; contentType: string | null; body: unknown } | undefined;
    server.use(
      http.post('/api/events/42/book', async ({ request }) => {
        received = {
          auth: request.headers.get('Authorization'),
          contentType: request.headers.get('Content-Type'),
          body: await request.json(),
        };
        return HttpResponse.json({ booking: { id: 'b1' } }, { status: 201 });
      }),
    );

    const result = await apiRequest<{ booking: { id: string } }>('/api/events/42/book', {
      method: 'POST',
      body: { tickets: 2 },
      token: 'abc.def.ghi',
    });

    expect(result).toEqual({ booking: { id: 'b1' } });
    expect(received).toEqual({
      auth: 'Bearer abc.def.ghi',
      contentType: 'application/json',
      body: { tickets: 2 },
    });
  });

  it('sends no Authorization header without a token', async () => {
    let auth: string | null = 'unset';
    server.use(
      http.get('/api/health', ({ request }) => {
        auth = request.headers.get('Authorization');
        return HttpResponse.json({ status: 'ok' });
      }),
    );

    await apiRequest('/api/health');

    expect(auth).toBeNull();
  });

  it('resolves to undefined for 204 No Content', async () => {
    server.use(http.delete('/api/events/42', () => new HttpResponse(null, { status: 204 })));

    await expect(apiRequest('/api/events/42', { method: 'DELETE', token: 't' })).resolves.toBeUndefined();
  });
});
