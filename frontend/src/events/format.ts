import type { EventCategory } from './events-api';

/** Display currency and locale. The API stores whole cents and is currency-agnostic. */
const LOCALE = 'en-US';
const CURRENCY = 'USD';

const priceFormat = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });

/** Integer cents to a price label; a free event reads "Free". */
export function formatPrice(cents: number): string {
  return cents === 0 ? 'Free' : priceFormat.format(cents / 100);
}

/** The API's UTC instant, shown in the viewer's time zone unless one is given. */
export function formatEventDate(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).format(new Date(iso));
}

export function seatsLabel(seats: number): string {
  if (seats === 0) return 'Sold out';
  return seats === 1 ? '1 seat left' : `${seats} seats left`;
}

/** "concert" -> "Concert". */
export function categoryLabel(category: EventCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}
