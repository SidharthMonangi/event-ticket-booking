import { Link } from 'react-router';
import { usePageTitle } from '../components/layout/use-page-title';

export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <div className="py-20 text-center">
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-ink-muted">That page doesn't exist, or it may have moved.</p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-strong"
      >
        Back to events
      </Link>
    </div>
  );
}
