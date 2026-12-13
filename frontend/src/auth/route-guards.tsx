import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './auth-context';

/**
 * Layout route for pages that need a signed-in user. A signed-out visitor goes to /login, and
 * the path they asked for travels along as state so login can send them back to it.
 * These guards only shape the UI: the API enforces the same rules on every request.
 */
export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

/** Layout route for admin pages; nest it inside RequireAuth. Non-admins go back to the events page. */
export function RequireAdmin() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <Outlet />;
}
