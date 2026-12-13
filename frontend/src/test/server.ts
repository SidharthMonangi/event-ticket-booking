import { setupServer } from 'msw/node';

/**
 * Mock API for component tests. It starts with no handlers: each test declares exactly the
 * responses it relies on with server.use(...), and any request it did not expect fails the test.
 */
export const server = setupServer();
