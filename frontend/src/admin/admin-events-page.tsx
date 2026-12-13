import { useState } from 'react';
import { apiRequest } from '../api/client';
import { useApiQuery } from '../api/use-api-query';
import { useAuth } from '../auth/auth-context';
import { PageHeader } from '../components/layout/page-header';
import { Button } from '../components/ui/button';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { Notice } from '../components/ui/notice';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/states';
import type { EventSummary } from '../events/events-api';
import { categoryLabel, formatEventDate, formatPrice } from '../events/format';
import { AddSeatsDialog } from './add-seats-dialog';
import { EMPTY_EVENT_FORM, formFromEvent, type EventBody } from './event-form';
import { EventFormDialog } from './event-form-dialog';

type RowAction = 'edit' | 'add-seats' | 'delete';
type Dialog = { kind: 'create' } | { kind: RowAction; event: EventSummary } | null;

export function AdminEventsPage() {
  const { token } = useAuth();
  const query = useApiQuery<{ events: EventSummary[] }>('/api/events');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const close = () => setDialog(null);

  /** After any successful change: close the dialog, say what happened, refresh in place. */
  function done(message: string) {
    setDialog(null);
    setNotice(message);
    query.refresh();
  }

  async function create(body: EventBody) {
    await apiRequest('/api/events', { method: 'POST', body, token });
    done(`Created ${body.name.trim()}.`);
  }

  async function update(event: EventSummary, body: EventBody) {
    await apiRequest(`/api/events/${event.id}`, { method: 'PUT', body, token });
    done(`Saved ${body.name.trim()}.`);
  }

  async function remove(event: EventSummary) {
    await apiRequest(`/api/events/${event.id}`, { method: 'DELETE', token });
    done(`Deleted ${event.name}.`);
  }

  async function addSeats(event: EventSummary, seats: number) {
    await apiRequest(`/api/events/${event.id}/add-seats`, { method: 'POST', body: { seats }, token });
    done(`Added ${seats === 1 ? '1 seat' : `${seats} seats`} to ${event.name}.`);
  }

  return (
    <>
      <PageHeader
        title="Manage events"
        description="Create, edit and remove upcoming events, or add seats to them."
        actions={<Button onClick={() => setDialog({ kind: 'create' })}>New event</Button>}
      />
      {notice && <Notice onDismiss={() => setNotice(null)}>{notice}</Notice>}
      {query.status === 'loading' && <LoadingState label="Loading events" />}
      {query.status === 'error' && <ErrorState message={query.message} onRetry={query.reload} />}
      {query.status === 'success' && query.data.events.length === 0 && (
        <EmptyState title="No upcoming events">Create one with “New event”.</EmptyState>
      )}
      {query.status === 'success' && query.data.events.length > 0 && (
        <EventsTable events={query.data.events} onAction={(kind, event) => setDialog({ kind, event })} />
      )}

      {dialog?.kind === 'create' && (
        <EventFormDialog
          title="New event"
          submitLabel="Create event"
          initial={EMPTY_EVENT_FORM}
          withSeats
          submit={create}
          onClose={close}
        />
      )}
      {dialog?.kind === 'edit' && (
        <EventFormDialog
          title={`Edit ${dialog.event.name}`}
          submitLabel="Save changes"
          initial={formFromEvent(dialog.event)}
          withSeats={false}
          submit={(body) => update(dialog.event, body)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'add-seats' && (
        <AddSeatsDialog event={dialog.event} addSeats={(seats) => addSeats(dialog.event, seats)} onClose={close} />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          confirmLabel="Delete event"
          busyLabel="Deleting…"
          keepLabel="Keep event"
          onConfirm={() => remove(dialog.event)}
          onClose={close}
        >
          It will disappear from the events list. An event that already has bookings cannot be deleted.
        </ConfirmDialog>
      )}
    </>
  );
}

interface EventsTableProps {
  events: EventSummary[];
  onAction: (action: RowAction, event: EventSummary) => void;
}

function EventsTable({ events, onAction }: EventsTableProps) {
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-surface shadow-xs">
      <table className="w-full min-w-[46rem] text-left text-sm">
        <thead className="border-b border-line bg-canvas text-xs font-semibold tracking-wide text-ink-muted uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">Event</th>
            <th scope="col" className="px-4 py-3">When</th>
            <th scope="col" className="px-4 py-3 text-right">Price</th>
            <th scope="col" className="px-4 py-3 text-right">Seats</th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {events.map((event) => (
            <tr key={event.id} className="align-middle">
              <td className="px-4 py-3">
                <div className="font-semibold text-ink">{event.name}</div>
                <div className="mt-0.5 text-xs text-ink-muted">
                  <span className="font-mono">{event.eventCode}</span> · {categoryLabel(event.category)} ·{' '}
                  {event.venue}
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-ink-muted">{formatEventDate(event.dateTime)}</td>
              <td className="px-4 py-3 text-right font-medium text-ink">{formatPrice(event.ticketPrice)}</td>
              <td className={`px-4 py-3 text-right font-medium ${event.seatsAvailable === 0 ? 'text-danger' : 'text-ink'}`}>
                {event.seatsAvailable}
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" className="px-3 py-1.5" onClick={() => onAction('edit', event)}>
                    Edit
                  </Button>
                  <Button variant="ghost" className="px-3 py-1.5" onClick={() => onAction('add-seats', event)}>
                    Add seats
                  </Button>
                  <Button
                    variant="ghost"
                    className="px-3 py-1.5 text-danger hover:text-danger"
                    onClick={() => onAction('delete', event)}
                  >
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
