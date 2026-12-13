import { z } from 'zod';

/** Body of POST /api/events/:id/book. Whether that many seats are left is checked later (422). */
export const bookTicketsSchema = z.strictObject({
  tickets: z.int({ error: 'Tickets must be a whole number' }).min(1, 'Book at least 1 ticket'),
});
