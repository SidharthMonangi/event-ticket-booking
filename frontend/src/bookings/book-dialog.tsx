import { useState, type FormEvent } from 'react';
import { apiRequest, errorMessage } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { Alert } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/modal';
import { TextField } from '../components/ui/text-field';
import type { EventSummary } from '../events/events-api';
import { formatEventDate, formatPrice } from '../events/format';

interface BookDialogProps {
  event: EventSummary;
  onClose: () => void;
  onBooked: (tickets: number) => void;
}

/**
 * Picks a ticket quantity and books it. The quantity is checked here against the seats shown,
 * so an obviously invalid request is never sent; the API still decides, since seats may have
 * gone meanwhile, and its refusal is shown in the dialog.
 */
export function BookDialog({ event, onClose, onBooked }: BookDialogProps) {
  const { token } = useAuth();
  const [quantity, setQuantity] = useState('1');
  const [invalid, setInvalid] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const tickets = Number(quantity);
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;

  async function book(submitted: FormEvent<HTMLFormElement>) {
    submitted.preventDefault();
    if (!valid) {
      setInvalid(true);
      return;
    }
    setSubmitting(true);
    setFailure(null);
    try {
      await apiRequest(`/api/events/${event.id}/book`, { method: 'POST', body: { tickets }, token });
      onBooked(tickets);
    } catch (caught) {
      setFailure(errorMessage(caught));
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <p className="text-sm text-ink-muted">
        {formatEventDate(event.dateTime)} · {event.venue}
      </p>

      <form onSubmit={book} noValidate className="mt-5 space-y-5">
        {failure && <Alert>{failure}</Alert>}

        <TextField
          label="Tickets"
          type="number"
          inputMode="numeric"
          min={1}
          max={event.seatsAvailable}
          step={1}
          autoFocus
          value={quantity}
          onChange={(e) => {
            setQuantity(e.target.value);
            setInvalid(false);
          }}
          error={invalid ? `Choose between 1 and ${event.seatsAvailable} tickets.` : undefined}
          hint={invalid ? undefined : `${event.seatsAvailable} available`}
        />

        <div className="flex items-center justify-between rounded-lg bg-canvas px-4 py-3">
          <span className="text-sm text-ink-muted">
            {formatPrice(event.ticketPrice)} × {valid ? tickets : '–'}
          </span>
          <span className="text-base font-semibold text-ink">
            {valid ? formatPrice(event.ticketPrice * tickets) : '–'}
          </span>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
