import type { RouteObject } from 'react-router';
import { LoginPage } from './auth/login-page';
import { RegisterPage } from './auth/register-page';
import { RedirectIfSignedIn, RequireAdmin, RequireAuth } from './auth/route-guards';
import { MyBookingsPage } from './bookings/my-bookings-page';
import { AppShell } from './components/layout/app-shell';
import { PageHeader } from './components/layout/page-header';
import { EventsPage } from './events/events-page';
import { NotFoundPage } from './pages/not-found-page';

/**
 * The whole route table. Kept apart from App so tests can mount the real routes in a memory
 * router. Every page except sign-in and registration needs a signed-in user, as the spec makes
 * all event and booking endpoints protected.
 */
export const appRoutes: RouteObject[] = [
  {
    element: <RedirectIfSignedIn />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <EventsPage /> },
          { path: '/bookings', element: <MyBookingsPage /> },
          {
            element: <RequireAdmin />,
            children: [{ path: '/admin', element: <PageHeader title="Manage events" /> }],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
