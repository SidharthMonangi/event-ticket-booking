import { useState, type FormEvent } from 'react';
import { errorMessage } from '../api/client';
import { Alert } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/modal';
import { TextField } from '../components/ui/text-field';
import type { EventSummary } from '../events/events-api';

interface AddSeatsDialogProps {
  event: EventSummary;
  /** Sends the request; throws if the API refuses. */
  addSeats: (seats: number) => Promise<void>;
  onClose: () => void;
}

/** Adds seats to an event: the count to add, never a new total, as the API defines it. */
export function AddSeatsDialog({ event, addSeats, onClose }: AddSeatsDialogProps) {
  const [count, setCount] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function add(submitted: FormEvent<HTMLFormElement>) {
    submitted.preventDefault();
    const seats = Number(count);
    if (count.trim() === '' || !Number.isInteger(seats) || seats < 1) {
      setInvalid(true);
      return;
    }
    setSubmitting(true);
    setFailure(null);
    try {
      await addSeats(seats);
    } catch (caught) {
      setFailure(errorMessage(caught));
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={add} noValidate className="space-y-5">
        {failure && <Alert>{failure}</Alert>}
        <TextField
          label="Seats to add"
          inputMode="numeric"
          autoFocus
          value={count}
          onChange={(e) => {
            setCount(e.target.value);
            setInvalid(false);
          }}
          error={invalid ? 'Enter a whole number of seats, at least 1.' : undefined}
          hint={invalid ? undefined : `${event.seatsAvailable} available now`}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Adding…' : 'Add seats'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
