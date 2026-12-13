import { useEffect } from 'react';

const APP_NAME = 'Event Ticket Booking';

/** Titles the browser tab "<page> · Event Ticket Booking" while the calling page is shown. */
export function usePageTitle(page: string): void {
  useEffect(() => {
    document.title = `${page} · ${APP_NAME}`;
  }, [page]);
}
