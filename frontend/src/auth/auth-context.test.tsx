import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../test/server';
import { AuthProvider, SESSION_KEY, useAuth } from './auth-context';

const alice = {
  id: 'u1',
  name: 'Alice',
  email: 'alice@example.com',
  role: 'USER' as const,
  createdAt: '2026-12-01T10:00:00.000Z',
};

/** A JWT-shaped token whose payload expires at `exp` (seconds). The signature is never checked here. */
function tokenExpiringAt(exp: number): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: alice.id, role: 'USER', exp })}.signature`;
}

const validToken = tokenExpiringAt(Math.floor(Date.now() / 1000) + 3600);

function Probe() {
  const { user, token, login, logout } = useAuth();
  return (
    <div>
      <p>{user ? `Signed in as ${user.name}` : 'Signed out'}</p>
      <p data-testid="token">{token ?? ''}</p>
      <button onClick={() => login('alice@example.com', 'secret-password')}>Log in</button>
      <button onClick={logout}>Log out</button>
    </div>
  );
}

const renderProbe = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

describe('AuthProvider', () => {
  it('logs in with the API, exposes the user and token, and keeps them after a reload', async () => {
    let body: unknown;
    server.use(
      http.post('/api/auth/login', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ token: validToken, user: alice });
      }),
    );
    const view = renderProbe();
    expect(screen.getByText('Signed out')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Signed in as Alice')).toBeInTheDocument();
    expect(screen.getByTestId('token')).toHaveTextContent(validToken);
    expect(body).toEqual({ email: 'alice@example.com', password: 'secret-password' });

    view.unmount();
    renderProbe();
    expect(screen.getByText('Signed in as Alice')).toBeInTheDocument();
  });

  it('logs out, forgetting the session for good', async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: validToken, user: alice }));
    const view = renderProbe();
    expect(screen.getByText('Signed in as Alice')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(screen.getByText('Signed out')).toBeInTheDocument();
    view.unmount();
    renderProbe();
    expect(screen.getByText('Signed out')).toBeInTheDocument();
  });

  it.each([
    ['an expired token', JSON.stringify({ token: tokenExpiringAt(Math.floor(Date.now() / 1000) - 1), user: alice })],
    ['a token that is not a JWT', JSON.stringify({ token: 'garbage', user: alice })],
    ['unreadable JSON', '{not json'],
  ])('starts signed out, and clears storage, when the stored session has %s', (_case, stored) => {
    localStorage.setItem(SESSION_KEY, stored);

    renderProbe();

    expect(screen.getByText('Signed out')).toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
