import { useState } from 'react';
import { apiRequest, errorMessage } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { Alert } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/modal';
import { ticketsFor } from './booking-format';
import type { MyBooking } from './bookings-api';

interface CancelDialogProps {
  booking: MyBooking;
  onClose: () => void;
  onCancelled: () => void;
}

/** Asks before cancelling, since a cancelled booking cannot be restored. */
export function CancelDialog({ booking, onClose, onCancelled }: CancelDialogProps) {
  const { token } = useAuth();
  const [failure, setFailure] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function cancel() {
    setSubmitting(true);
    setFailure(null);
    try {
      await apiRequest(`/api/bookings/${booking.id}/cancel`, { method: 'POST', token });
      onCancelled();
    } catch (caught) {
      setFailure(errorMessage(caught));
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Cancel this booking?" onClose={onClose}>
      <div className="space-y-5">
        {failure && <Alert>{failure}</Alert>}
        <p className="text-sm text-ink-muted">
          Your <strong className="font-semibold text-ink">{ticketsFor(booking)}</strong> will be released for
          others to book. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" autoFocus onClick={onClose}>
            Keep booking
          </Button>
          <Button variant="danger" onClick={cancel} disabled={submitting}>
            {submitting ? 'Cancelling…' : 'Yes, cancel'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

