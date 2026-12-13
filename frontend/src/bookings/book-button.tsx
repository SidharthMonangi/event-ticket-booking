import { Button } from '../components/ui/button';
import type { EventSummary } from '../events/events-api';

/**
 * The card's booking control. Sold-out and started events get a disabled button saying why,
 * rather than inviting a request the API is bound to refuse.
 */
export function BookButton({ event, onBook }: { event: EventSummary; onBook: () => void }) {
  if (new Date(event.dateTime).getTime() <= Date.now()) {
    return (
      <Button variant="secondary" disabled>
        Started
      </Button>
    );
  }
  if (event.seatsAvailable === 0) {
    return (
      <Button variant="secondary" disabled>
        Sold out
      </Button>
    );
  }
  return <Button onClick={onBook}>Book</Button>;
}
