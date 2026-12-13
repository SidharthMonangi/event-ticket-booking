import { apiRequest } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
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

  async function cancel() {
    await apiRequest(`/api/bookings/${booking.id}/cancel`, { method: 'POST', token });
    onCancelled();
  }

  return (
    <ConfirmDialog
      title="Cancel this booking?"
      confirmLabel="Yes, cancel"
      busyLabel="Cancelling…"
      keepLabel="Keep booking"
      onConfirm={cancel}
      onClose={onClose}
    >
      Your <strong className="font-semibold text-ink">{ticketsFor(booking)}</strong> will be released for others
      to book. This cannot be undone.
    </ConfirmDialog>
  );
}
