import { useApiQuery } from '../api/use-api-query';
import { PageHeader } from '../components/layout/page-header';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/states';
import { EventCard } from './event-card';
import type { EventSummary } from './events-api';

export function EventsPage() {
  const query = useApiQuery<{ events: EventSummary[] }>('/api/events');

  return (
    <>
      <PageHeader title="Upcoming events" description="Find something to go to and book your seats." />
      {query.status === 'loading' && <LoadingState label="Loading events" />}
      {query.status === 'error' && <ErrorState message={query.message} onRetry={query.reload} />}
      {query.status === 'success' &&
        (query.data.events.length === 0 ? (
          <EmptyState title="No upcoming events">Check back soon: new events are added regularly.</EmptyState>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {query.data.events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ))}
    </>
  );
}
