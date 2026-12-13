import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderRoutes } from '../test/render';
import { server } from '../test/server';
import { tokenExpiringAt, userNamed } from '../test/session';
import { RegisterPage } from './register-page';

const routes = [
  { path: '/register', element: <RegisterPage /> },
  { path: '/', element: <p>Events page</p> },
];

async function fillAndSubmit({ name = 'Alice', email = 'alice@example.com', password = 'secret-password' } = {}) {
  const user = userEvent.setup();
  if (name) await user.type(screen.getByLabelText('Full name'), name);
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

function rejectRegistration(status: number, error: object) {
  server.use(http.post('/api/auth/register', () => HttpResponse.json({ error }, { status })));
}

describe('RegisterPage', () => {
  it('creates the account, signs the new user in and goes to the events page', async () => {
    const calls: string[] = [];
    server.use(
      http.post('/api/auth/register', async ({ request }) => {
        calls.push(`register ${JSON.stringify(await request.json())}`);
        return HttpResponse.json({ user: userNamed('Alice') }, { status: 201 });
      }),
      http.post('/api/auth/login', async ({ request }) => {
        calls.push(`login ${JSON.stringify(await request.json())}`);
        return HttpResponse.json({
          token: tokenExpiringAt(Math.floor(Date.now() / 1000) + 3600),
          user: userNamed('Alice'),
        });
      }),
    );
    renderRoutes(routes, '/register');

    await fillAndSubmit();

    expect(await screen.findByText('Events page')).toBeInTheDocument();
    expect(calls).toEqual([
      'register {"name":"Alice","email":"alice@example.com","password":"secret-password"}',
      'login {"email":"alice@example.com","password":"secret-password"}',
    ]);
  });

  it("shows each invalid field's message on that field", async () => {
    rejectRegistration(400, {
      code: 'VALIDATION_ERROR',
      message: 'Invalid request body',
      details: [
        { path: 'email', message: 'Email must be a valid email address' },
        { path: 'password', message: 'Password must be at least 8 characters' },
      ],
    });
    renderRoutes(routes, '/register');

    await fillAndSubmit({ email: 'not-an-email', password: 'short' });

    const email = await screen.findByLabelText('Email');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Email must be a valid email address');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Password must be at least 8 characters');
    expect(screen.getByLabelText('Full name')).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('Events page')).not.toBeInTheDocument();
  });

  it('shows a taken email on the email field', async () => {
    rejectRegistration(409, { code: 'CONFLICT', message: 'Email is already registered' });
    renderRoutes(routes, '/register');

    await fillAndSubmit();

    expect(await screen.findByLabelText('Email')).toHaveAccessibleDescription('Email is already registered');
  });

  it('shows other failures in an alert', async () => {
    rejectRegistration(500, { code: 'INTERNAL_ERROR', message: 'Something went wrong' });
    renderRoutes(routes, '/register');

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
  });

  it('links to the sign-in page', () => {
    renderRoutes(routes, '/register');

    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });
});
