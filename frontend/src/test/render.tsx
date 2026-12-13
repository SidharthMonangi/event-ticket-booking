import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { AuthProvider } from '../auth/auth-context';

type Entry = string | { pathname: string; state?: unknown };

/** Renders routes inside the real AuthProvider and an in-memory router starting at `entry`. */
export function renderRoutes(routes: RouteObject[], entry: Entry = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [entry] });
  const view = render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
  return { router, ...view };
}
