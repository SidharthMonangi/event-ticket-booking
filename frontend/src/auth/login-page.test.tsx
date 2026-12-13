import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderRoutes } from '../test/render';
import { server } from '../test/server';
import { tokenExpiringAt, userNamed } from '../test/session';
import { LoginPage } from './login-page';

const routes = [
  { path: '/login', element: <LoginPage /> },
  { path: '/', element: <p>Events page</p> },
  { path: '/bookings', element: <p>My bookings page</p> },
];

function respondToLogin() {
  const requests: unknown[] = [];
  server.use(
    http.post('/api/auth/login', async ({ request }) => {
      requests.push(await request.json());
      return HttpResponse.json({
        token: tokenExpiringAt(Math.floor(Date.now() / 1000) + 3600),
        user: userNamed('Alice'),
      });
    }),
  );
  return requests;
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginPage', () => {
  it('signs in and goes to the events page', async () => {
    const requests = respondToLogin();
    renderRoutes(routes, '/login');

    await fillAndSubmit('alice@example.com', 'secret-password');

    expect(await screen.findByText('Events page')).toBeInTheDocument();
    expect(requests).toEqual([{ email: 'alice@example.com', password: 'secret-password' }]);
  });

  it('returns to the page the user was sent away from', async () => {
    respondToLogin();
    renderRoutes(routes, { pathname: '/login', state: { from: '/bookings' } });

    await fillAndSubmit('alice@example.com', 'secret-password');

    expect(await screen.findByText('My bookings page')).toBeInTheDocument();
  });

  it("shows the server's message and stays on the page when the credentials are wrong", async () => {
    server.use(
      http.post('/api/auth/login', () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
          { status: 401 },
        ),
      ),
    );
    renderRoutes(routes, '/login');

    await fillAndSubmit('alice@example.com', 'wrong-password');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
    expect(screen.queryByText('Events page')).not.toBeInTheDocument();
  });

  it('links to the registration page', () => {
    renderRoutes(routes, '/login');

    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
  });
});
