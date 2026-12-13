import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, expect } from 'vitest';
import { server } from './server';

// MSW only logs a request no handler matched, and the page under test often swallows the
// failure into an error state. Collect them so the test that made one fails.
const unhandled: string[] = [];
server.events.on('request:unhandled', ({ request }) => {
  unhandled.push(`${request.method} ${new URL(request.url).pathname}`);
});

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  localStorage.clear();
  const unexpected = unhandled.splice(0);
  expect(unexpected, 'requests made without a matching MSW handler').toEqual([]);
});
afterAll(() => server.close());
