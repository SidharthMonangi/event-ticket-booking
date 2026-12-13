import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useApiQuery } from '../api/use-api-query';
import { BookButton } from '../bookings/book-button';
import { BookDialog } from '../bookings/book-dialog';
import { ticketCount } from '../bookings/booking-format';
import { PageHeader } from '../components/layout/page-header';
import { Notice } from '../components/ui/notice';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/states';
import { EventCard } from './event-card';
import type { EventSummary } from './events-api';
import { SearchFilters } from './search-filters';
import { eventsApiPath, hasFilters } from './search-params';

export function EventsPage() {
  const [params] = useSearchParams();
  const query = useApiQuery<{ events: EventSummary[] }>(eventsApiPath(params));
  const [booking, setBooking] = useState<EventSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function booked(event: EventSummary, tickets: number) {
    setBooking(null);
    setNotice(`Booked ${ticketCount(tickets)} for ${event.name}.`);
    query.refresh();
  }

  return (
    <>
      <PageHeader title="Upcoming events" description="Find something to go to and book your seats." />
      {notice && <Notice onDismiss={() => setNotice(null)}>{notice}</Notice>}
      <SearchFilters key={params.toString()} />
      {query.status === 'loading' && <LoadingState label="Loading events" />}
      {query.status === 'error' && <ErrorState message={query.message} onRetry={query.reload} />}
      {query.status === 'success' && (
        <EventResults events={query.data.events} filtering={hasFilters(params)} onBook={setBooking} />
      )}
      {booking && (
        <BookDialog
          event={booking}
          onClose={() => setBooking(null)}
          onBooked={(tickets) => booked(booking, tickets)}
        />
      )}
    </>
  );
}

interface EventResultsProps {
  events: EventSummary[];
  filtering: boolean;
  onBook: (event: EventSummary) => void;
}

/** The loaded list; while filtering it also reports how many events matched. */
function EventResults({ events, filtering, onBook }: EventResultsProps) {
  return (
    <>
      {filtering && (
        <p className="mb-4 text-sm font-medium text-ink-muted" aria-live="polite">
          {events.length === 1 ? '1 event found' : `${events.length} events found`}
        </p>
      )}
      {events.length === 0 && filtering && (
        <EmptyState title="No events match your filters">Try widening the dates or price range.</EmptyState>
      )}
      {events.length === 0 && !filtering && (
        <EmptyState title="No upcoming events">Check back soon: new events are added regularly.</EmptyState>
      )}
      {events.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              actions={<BookButton event={event} onBook={() => onBook(event)} />}
            />
          ))}
        </div>
      )}
    </>
  );
}
