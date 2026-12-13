import type { ReactNode } from 'react';
import type { EventCategory, EventSummary } from './events-api';
import { formatEventDate, formatPrice, seatsLabel } from './format';

const CATEGORY_STYLES: Record<EventCategory, string> = {
  concert: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/15',
  conference: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  sports: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  theatre: 'bg-amber-50 text-amber-800 ring-amber-600/20',
};

export function categoryLabel(category: EventCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

/** One event in the list. `actions` is the card's footer, e.g. the booking controls. */
export function EventCard({ event, actions }: { event: EventSummary; actions?: ReactNode }) {
  const soldOut = event.seatsAvailable === 0;
  const fewLeft = !soldOut && event.seatsAvailable <= 10;

  return (
    <article className="flex flex-col rounded-card border border-line bg-surface p-5 shadow-xs transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${CATEGORY_STYLES[event.category]}`}
        >
          {categoryLabel(event.category)}
        </span>
        <span className="text-lg font-semibold text-ink">{formatPrice(event.ticketPrice)}</span>
      </div>

      <h2 className="mt-3 text-lg leading-snug font-semibold text-ink">{event.name}</h2>

      <dl className="mt-3 space-y-1.5 text-sm text-ink-muted">
        <div className="flex gap-2">
          <dt className="sr-only">When</dt>
          <dd>
            <time dateTime={event.dateTime}>{formatEventDate(event.dateTime)}</time>
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="sr-only">Where</dt>
          <dd>{event.venue}</dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <span
          className={`text-sm font-medium ${soldOut ? 'text-danger' : fewLeft ? 'text-amber-700' : 'text-success'}`}
        >
          {seatsLabel(event.seatsAvailable)}
        </span>
        {actions}
      </div>
    </article>
  );
}
