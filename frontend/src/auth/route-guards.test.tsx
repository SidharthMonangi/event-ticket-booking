import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { signInAs } from '../test/session';
import { AuthProvider } from './auth-context';
import { RequireAdmin, RequireAuth } from './route-guards';

function LoginPage() {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? 'nowhere';
  return <p>Login page (back to {from})</p>;
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: '/', element: <p>Events page</p> },
          { path: '/bookings', element: <p>My bookings page</p> },
          {
            element: <RequireAdmin />,
            children: [{ path: '/admin', element: <p>Admin page</p> }],
          },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
  return router;
}

describe('RequireAuth', () => {
  it('sends a signed-out visitor to the login page, remembering where they were going', () => {
    const router = renderAt('/bookings?tab=past');

    expect(screen.getByText('Login page (back to /bookings?tab=past)')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('shows the page to a signed-in user', () => {
    signInAs('USER');

    renderAt('/bookings');

    expect(screen.getByText('My bookings page')).toBeInTheDocument();
  });
});

describe('RequireAdmin', () => {
  it('shows the page to an admin', () => {
    signInAs('ADMIN');

    renderAt('/admin');

    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });

  it('sends a signed-in non-admin back to the events page', () => {
    signInAs('USER');

    const router = renderAt('/admin');

    expect(screen.getByText('Events page')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('sends a signed-out visitor to the login page', () => {
    renderAt('/admin');

    expect(screen.getByText('Login page (back to /admin)')).toBeInTheDocument();
  });
});
