import type { ReactNode } from 'react';

/** A success message for something the user just did, announced politely, dismissible. */
export function Notice({ children, onDismiss }: { children: ReactNode; onDismiss: () => void }) {
  return (
    <div
      role="status"
      className="mb-6 flex items-center justify-between gap-4 rounded-card border border-success/25 bg-success/10 px-4 py-3 text-sm font-medium text-success"
    >
      <span>{children}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-md px-2 py-1 text-xs font-semibold hover:bg-success/15 focus-visible:ring-2 focus-visible:ring-success/40 focus-visible:outline-none"
      >
        Dismiss
      </button>
    </div>
  );
}
