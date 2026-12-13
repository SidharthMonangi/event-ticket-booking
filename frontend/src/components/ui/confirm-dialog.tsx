import { useState, type ReactNode } from 'react';
import { errorMessage } from '../../api/client';
import { Alert } from './alert';
import { Button } from './button';
import { Modal } from './modal';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busyLabel: string;
  keepLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/**
 * Asks before a destructive action. Focus starts on the safe choice, so Enter never destroys
 * anything by accident; if the action is refused, the reason stays in the dialog.
 */
export function ConfirmDialog({ title, children, confirmLabel, busyLabel, keepLabel, onConfirm, onClose }: ConfirmDialogProps) {
  const [failure, setFailure] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function confirm() {
    setSubmitting(true);
    setFailure(null);
    try {
      await onConfirm();
    } catch (caught) {
      setFailure(errorMessage(caught));
      setSubmitting(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-5">
        {failure && <Alert>{failure}</Alert>}
        <div className="text-sm text-ink-muted">{children}</div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" autoFocus onClick={onClose}>
            {keepLabel}
          </Button>
          <Button variant="danger" onClick={confirm} disabled={submitting}>
            {submitting ? busyLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
