import type { ReactNode } from 'react';
import { usePageTitle } from '../components/layout/use-page-title';

/** The centred card shared by the sign-in and registration pages. */
export function AuthCard({ pageTitle, title, subtitle, children, footer }: {
  /** The browser tab title, e.g. "Sign in"; the heading can be friendlier. */
  pageTitle: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  usePageTitle(pageTitle);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,var(--color-brand-soft),transparent_60%)] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white shadow-sm">
            ET
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>
        </div>
        <div className="rounded-card border border-line bg-surface p-6 shadow-sm">{children}</div>
        <p className="mt-6 text-center text-sm text-ink-muted">{footer}</p>
      </div>
    </main>
  );
}
