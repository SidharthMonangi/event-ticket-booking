import { z } from 'zod';
import { EVENT_CATEGORIES } from './event.js';

/** Postgres INTEGER is 32-bit; larger values must be rejected here, not by the database. */
const MAX_INT32 = 2_147_483_647;

/** Strict: unknown fields such as `id` are rejected rather than silently ignored. */
export const createEventSchema = z.strictObject({
  eventCode: z
    .string({ error: 'Event code is required' })
    .trim()
    .regex(/^[A-Za-z0-9-]{3,20}$/, 'Event code must be 3-20 letters, digits or hyphens'),
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required'),
  venue: z.string({ error: 'Venue is required' }).trim().min(1, 'Venue is required'),
  category: z.enum(EVENT_CATEGORIES, {
    error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
  }),
  // An explicit offset (Z or +hh:mm) is required so the instant is unambiguous: UTC end to end.
  dateTime: z.iso
    .datetime({ offset: true, error: 'Date and time must be ISO 8601 with a time zone offset' })
    .transform((value) => new Date(value)),
  ticketPrice: z
    .int({ error: 'Ticket price must be a whole number of cents' })
    .min(0, 'Ticket price cannot be negative')
    .max(MAX_INT32, 'Ticket price is too large'),
  seatsAvailable: z
    .int({ error: 'Seats available must be a whole number' })
    .min(1, 'Seats available must be at least 1')
    .max(MAX_INT32, 'Seats available is too large'),
});

/**
 * PUT replaces every editable field. Seats are not editable here (they change through bookings
 * and add-seats), so sending seatsAvailable is an unknown field and rejected.
 */
export const updateEventSchema = createEventSchema.omit({ seatsAvailable: true });

/** An optional text filter; blank means "no filter" rather than "match nothing". */
const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined));

/** Query string for GET /api/events/search. Strict, so a misspelt filter is reported, not ignored. */
/** An optional price bound from the query string: whole cents, written as digits only. */
const optionalCents = z
  .string()
  .regex(/^\d+$/, 'Price must be a whole number of cents')
  .transform(Number)
  .pipe(z.int().max(MAX_INT32, 'Price is too large'))
  .optional();

/** An optional ISO 8601 instant with an explicit offset, as for event dates. */
const optionalInstant = z.iso
  .datetime({ offset: true, error: 'Date and time must be ISO 8601 with a time zone offset' })
  .transform((value) => new Date(value))
  .optional();

export const searchEventsSchema = z.strictObject({
  name: optionalText,
  venue: optionalText,
  category: z
    .enum(EVENT_CATEGORIES, { error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` })
    .optional(),
  from: optionalInstant,
  to: optionalInstant,
  minPrice: optionalCents,
  maxPrice: optionalCents,
})
  // An inverted range can never match, so it is a mistake worth reporting rather than an empty list.
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { path: ['minPrice'], message: 'Minimum price cannot be above maximum price' },
  )
  .refine(
    ({ from, to }) => from === undefined || to === undefined || from.getTime() <= to.getTime(),
    { path: ['from'], message: '"from" cannot be after "to"' },
  );

/** Body of POST /api/events/:id/add-seats: how many seats to add (never a new total). */
export const addSeatsSchema = z.strictObject({
  seats: z
    .int({ error: 'Seats must be a whole number' })
    .min(1, 'Add at least 1 seat')
    .max(MAX_INT32, 'Seats is too large'),
});
