import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { appRoutes } from './app-routes';
import { SESSION_KEY } from './auth/auth-context';
import { renderRoutes } from './test/render';
import { server } from './test/server';
import { signInAs } from './test/session';

describe('app routes', () => {
  // Pages load their data; these tests are about routing, so give each an empty list.
  beforeEach(() => {
    server.use(
      http.get('/api/events', () => HttpResponse.json({ events: [] })),
      http.get('/api/bookings/me', () => HttpResponse.json({ bookings: [] })),
    );
  });

  it('sends a signed-out visitor to the sign-in page', () => {
    const { router } = renderRoutes(appRoutes, '/');

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('shows a signed-in user the main navigation and their name, without the admin link', () => {
    signInAs('USER', 'Alice');

    renderRoutes(appRoutes, '/');

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/');
    expect(within(nav).getByRole('link', { name: 'My bookings' })).toHaveAttribute('href', '/bookings');
    expect(within(nav).queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('shows an admin the admin link', () => {
    signInAs('ADMIN');

    renderRoutes(appRoutes, '/');

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
  });

  it('signs out to the sign-in page and forgets the session', async () => {
    signInAs('USER');
    const { router } = renderRoutes(appRoutes, '/bookings');

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it.each(['/login', '/register'])('sends a signed-in user away from %s to the events page', (path) => {
    signInAs('USER');

    const { router } = renderRoutes(appRoutes, path);

    expect(router.state.location.pathname).toBe('/');
  });

  it('shows a not-found page for an unknown path, with a way back', () => {
    signInAs('USER');

    renderRoutes(appRoutes, '/no/such/page');

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/');
  });

  it.each([
    [null, '/login', 'Sign in · Event Ticket Booking'],
    [null, '/register', 'Create account · Event Ticket Booking'],
    ['USER', '/', 'Upcoming events · Event Ticket Booking'],
    ['USER', '/bookings', 'My bookings · Event Ticket Booking'],
    ['ADMIN', '/admin', 'Manage events · Event Ticket Booking'],
    ['USER', '/no/such/page', 'Page not found · Event Ticket Booking'],
  ] as const)('as %s, titles the browser tab for %s', (role, path, title) => {
    if (role) signInAs(role);

    renderRoutes(appRoutes, path);

    expect(document.title).toBe(title);
  });
});
