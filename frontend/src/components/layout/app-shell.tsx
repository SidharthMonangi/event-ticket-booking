import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../../auth/auth-context';
import { Button } from '../ui/button';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-brand-soft text-brand-strong' : 'text-ink-muted hover:bg-canvas hover:text-ink'
  }`;

/** Frame for every signed-in page: header with navigation, the signed-in user and sign-out. */
export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-ink">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand text-sm font-bold text-white">
              ET
            </span>
            <span className="hidden sm:inline">Event Tickets</span>
          </NavLink>

          <nav aria-label="Main" className="flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              My bookings
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-ink-muted md:inline">{user?.name}</span>
            <Button variant="secondary" onClick={signOut} className="px-3 py-2">
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
