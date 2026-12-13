import { useSearchParams } from 'react-router';
import { useApiQuery } from '../api/use-api-query';
import { PageHeader } from '../components/layout/page-header';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/states';
import { EventCard } from './event-card';
import type { EventSummary } from './events-api';
import { hasFilters, SearchFilters } from './search-filters';
import { eventsApiPath } from './search-params';

export function EventsPage() {
  const [params] = useSearchParams();
  const filtering = hasFilters(params);
  const query = useApiQuery<{ events: EventSummary[] }>(eventsApiPath(params));

  return (
    <>
      <PageHeader title="Upcoming events" description="Find something to go to and book your seats." />
      <SearchFilters key={params.toString()} />

      {query.status === 'loading' && <LoadingState label="Loading events" />}
      {query.status === 'error' && <ErrorState message={query.message} onRetry={query.reload} />}
      {query.status === 'success' && (
        <>
          {filtering && (
            <p className="mb-4 text-sm font-medium text-ink-muted" aria-live="polite">
              {query.data.events.length === 1 ? '1 event found' : `${query.data.events.length} events found`}
            </p>
          )}
          {query.data.events.length === 0 ? (
            filtering ? (
              <EmptyState title="No events match your filters">Try widening the dates or price range.</EmptyState>
            ) : (
              <EmptyState title="No upcoming events">Check back soon: new events are added regularly.</EmptyState>
            )
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {query.data.events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
