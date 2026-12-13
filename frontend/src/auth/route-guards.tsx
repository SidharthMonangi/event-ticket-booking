import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './auth-context';

/*
 * Layout routes that gate pages. They only shape the UI: the API enforces the same rules on
 * every request.
 */

/** Pages that need a signed-in user. */
export function RequireAuth() {
  const { user } = useAuth();
  return user ? <Outlet /> : <RedirectToLogin />;
}

/** Admin pages. A signed-in non-admin goes back to the events page. */
export function RequireAdmin() {
  const { user } = useAuth();
  if (!user) return <RedirectToLogin />;
  return user.role === 'ADMIN' ? <Outlet /> : <Navigate to="/" replace />;
}

/** Sign-in and registration: a signed-in user has no use for them, so send them to the events page. */
export function RedirectIfSignedIn() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Outlet />;
}

/** Sends the visitor to /login, carrying the path they asked for so login can return them to it. */
function RedirectToLogin() {
  const location = useLocation();
  return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}
