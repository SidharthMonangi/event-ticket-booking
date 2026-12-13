import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../test/server';
import { AuthProvider, useAuth } from './auth-context';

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
  const { user, token, login } = useAuth();
  return (
    <div>
      <p>{user ? `Signed in as ${user.name}` : 'Signed out'}</p>
      <p data-testid="token">{token ?? ''}</p>
      <button onClick={() => login('alice@example.com', 'secret-password')}>Log in</button>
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
});
