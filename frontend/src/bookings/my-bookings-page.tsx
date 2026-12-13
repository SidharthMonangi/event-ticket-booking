import { Link } from 'react-router';
import { useApiQuery } from '../api/use-api-query';
import { PageHeader } from '../components/layout/page-header';
import { Button } from '../components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/states';
import { BookingCard } from './booking-card';
import type { MyBooking } from './bookings-api';

export function MyBookingsPage() {
  const query = useApiQuery<{ bookings: MyBooking[] }>('/api/bookings/me');

  return (
    <>
      <PageHeader title="My bookings" description="Your tickets, newest first." />
      {query.status === 'loading' && <LoadingState label="Loading your bookings" />}
      {query.status === 'error' && <ErrorState message={query.message} onRetry={query.reload} />}
      {query.status === 'success' && query.data.bookings.length === 0 && (
        <EmptyState title="No bookings yet">
          <Link to="/" className="font-semibold text-brand hover:text-brand-strong">
            Browse events
          </Link>
        </EmptyState>
      )}
      {query.status === 'success' && query.data.bookings.length > 0 && (
        <div className="space-y-3">
          {query.data.bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              actions={
                booking.cancellable && (
                  <Button variant="secondary" onClick={() => {}}>
                    Cancel booking
                  </Button>
                )
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
