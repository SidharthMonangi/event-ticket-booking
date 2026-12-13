import type { ReactNode } from 'react';
import { formatEventDate, formatPrice } from '../events/format';
import { ticketCount } from './booking-format';
import type { BookingStatus, MyBooking } from './bookings-api';

const STATUS: Record<BookingStatus, { label: string; className: string }> = {
  CONFIRMED: { label: 'Confirmed', className: 'bg-success/10 text-success ring-success/20' },
  CANCELLED: { label: 'Cancelled', className: 'bg-canvas text-ink-muted ring-line' },
};

/** One booking in the user's list. `actions` holds its controls, e.g. Cancel booking. */
export function BookingCard({ booking, actions }: { booking: MyBooking; actions?: ReactNode }) {
  const status = STATUS[booking.status];
  const cancelled = booking.status === 'CANCELLED';

  return (
    <article
      className={`flex flex-col gap-4 rounded-card border border-line bg-surface p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between ${
        cancelled ? 'opacity-75' : ''
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-ink">{booking.event.name}</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${status.className}`}>
            {status.label}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          <time dateTime={booking.event.dateTime}>{formatEventDate(booking.event.dateTime)}</time>
          <span aria-hidden> · </span>
          <span>{booking.event.venue}</span>
        </p>
      </div>

      <div className="flex items-center gap-5 sm:shrink-0">
        <dl className="flex gap-5 text-sm">
          <div>
            <dt className="text-xs text-ink-muted">Tickets</dt>
            <dd className="font-medium text-ink">{ticketCount(booking.tickets)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Total paid</dt>
            <dd className="font-medium text-ink">{formatPrice(booking.totalPrice)}</dd>
          </div>
        </dl>
        {actions}
      </div>
    </article>
  );
}
