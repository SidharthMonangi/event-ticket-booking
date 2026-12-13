import { useState, type FormEvent } from 'react';
import { ApiError, errorMessage } from '../api/client';
import { Alert } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/modal';
import { SelectField } from '../components/ui/select-field';
import { TextField } from '../components/ui/text-field';
import { EVENT_CATEGORIES } from '../events/events-api';
import { categoryLabel } from '../events/format';
import {
  toEventBody,
  type EventBody,
  type EventFormErrors,
  type EventFormField,
  type EventFormValues,
} from './event-form';

const CATEGORY_OPTIONS = EVENT_CATEGORIES.map((category) => ({ value: category, label: categoryLabel(category) }));
const FIELDS = new Set<string>(['eventCode', 'name', 'venue', 'category', 'dateTime', 'ticketPrice', 'seatsAvailable']);

interface EventFormDialogProps {
  title: string;
  submitLabel: string;
  initial: EventFormValues;
  /** Seats are set when creating; afterwards they change only through bookings and add-seats. */
  withSeats: boolean;
  submit: (body: EventBody) => Promise<void>;
  onClose: () => void;
}

/** Create or edit an event. Errors the API ties to a field are shown on that field. */
export function EventFormDialog({ title, submitLabel, initial, withSeats, submit, onClose }: EventFormDialogProps) {
  const [values, setValues] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState<EventFormErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const bind = (field: EventFormField) => ({
    value: values[field],
    error: fieldErrors[field],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value })),
  });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    const result = toEventBody(values, { withSeats });
    if (!result.ok) {
      setFieldErrors(result.errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await submit(result.body);
    } catch (caught) {
      const onFields = fieldErrorsFrom(caught);
      if (onFields) setFieldErrors(onFields);
      else setFailure(errorMessage(caught));
      setSubmitting(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        {failure && <Alert>{failure}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Event code" autoFocus placeholder="e.g. JAZZ-2031" {...bind('eventCode')} />
          <SelectField label="Category" options={CATEGORY_OPTIONS} {...bind('category')} />
        </div>
        <TextField label="Name" {...bind('name')} />
        <TextField label="Venue" {...bind('venue')} />
        <TextField label="Date and time" type="datetime-local" {...bind('dateTime')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ticket price ($)" inputMode="decimal" placeholder="0 for free" {...bind('ticketPrice')} />
          {withSeats && <TextField label="Seats" inputMode="numeric" {...bind('seatsAvailable')} />}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Field errors for a refusal the API ties to fields: validation details, or a taken event code. */
function fieldErrorsFrom(caught: unknown): EventFormErrors | null {
  if (!(caught instanceof ApiError)) return null;
  if (caught.code === 'CONFLICT' && caught.message.includes('Event code')) return { eventCode: caught.message };
  const onFields = caught.details.filter((issue) => FIELDS.has(issue.path));
  if (caught.code !== 'VALIDATION_ERROR' || onFields.length === 0) return null;
  return Object.fromEntries(onFields.map((issue) => [issue.path, issue.message]));
}
