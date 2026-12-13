import { useState } from 'react';
import { Button } from '../components/ui/button';
import type { EventSummary } from '../events/events-api';

/**
 * The card's booking control. Sold-out and started events get a disabled button saying why,
 * rather than inviting a request the API is bound to refuse. "Now" is read once, when the card
 * appears, so rendering stays pure; the API remains the authority if the event starts meanwhile.
 */
export function BookButton({ event, onBook }: { event: EventSummary; onBook: () => void }) {
  const [shownAt] = useState(Date.now);

  if (new Date(event.dateTime).getTime() <= shownAt) {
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
