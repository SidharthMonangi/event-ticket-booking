import { EVENT_CATEGORIES, type EventCategory } from './events-api';

/** Every filter the events page keeps in its URL. */
export const FILTER_KEYS = ['name', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'] as const;

export function hasFilters(params: URLSearchParams): boolean {
  return FILTER_KEYS.some((key) => params.get(key)?.trim());
}

/**
 * Filters live in the page URL in human terms (dates as YYYY-MM-DD, prices in dollars), so a
 * search can be bookmarked, shared and stepped through with Back. This translates them into the
 * search API's terms: ISO instants and whole cents. Unparseable values are dropped, not sent.
 */
export function eventsApiPath(params: URLSearchParams): string {
  const query = new URLSearchParams();

  for (const key of ['name', 'venue'] as const) {
    const text = params.get(key)?.trim();
    if (text) query.set(key, text);
  }

  const category = params.get('category');
  if (isCategory(category)) query.set('category', category);

  const from = startOfDay(params.get('from'));
  if (from) query.set('from', from.toISOString());
  const to = endOfDay(params.get('to'));
  if (to) query.set('to', to.toISOString());

  for (const key of ['minPrice', 'maxPrice'] as const) {
    const cents = dollarsToCents(params.get(key));
    if (cents !== null) query.set(key, String(cents));
  }

  return query.size === 0 ? '/api/events' : `/api/events/search?${query}`;
}

function isCategory(value: string | null): value is EventCategory {
  return EVENT_CATEGORIES.includes(value as EventCategory);
}

/** "2027-03-01" -> local midnight that day, or null if it is not such a date. */
function startOfDay(value: string | null): Date | null {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The last millisecond of that local day, so "to" includes events on that date. */
function endOfDay(value: string | null): Date | null {
  const start = startOfDay(value);
  return start && new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59, 59, 999);
}

/** "19.99" -> 1999; anything that is not a non-negative amount with up to 2 decimals -> null. */
function dollarsToCents(value: string | null): number | null {
  if (!value || !/^\d+(\.\d{1,2})?$/.test(value.trim())) return null;
  return Math.round(Number(value) * 100);
}
