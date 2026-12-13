import type { ReactNode } from 'react';

/** An error message that screen readers announce as soon as it appears. */
export function Alert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-lg border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger">
      {children}
    </div>
  );
}
