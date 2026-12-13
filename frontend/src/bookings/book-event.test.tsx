import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { EventsPage } from '../events/events-page';
import { anEvent } from '../test/fixtures';
import { renderRoutes } from '../test/render';
import { server } from '../test/server';
import { signInAs } from '../test/session';

const routes = [{ path: '/', element: <EventsPage /> }];

const cardFor = async (name: string) =>
  (await screen.findByRole('heading', { name })).closest('article') as HTMLElement;

describe('booking from the events page', () => {
  it('offers Book on an event with seats, but not on a sold-out or already-started one', async () => {
    signInAs('USER');
    server.use(
      http.get('/api/events', () =>
        HttpResponse.json({
          events: [
            anEvent(),
            anEvent({ id: 'e2', name: 'Sold Out Show', seatsAvailable: 0 }),
            anEvent({ id: 'e3', name: 'Already Started', dateTime: new Date(Date.now() - 60_000).toISOString() }),
          ],
        }),
      ),
    );

    renderRoutes(routes);

    expect(within(await cardFor('Jazz Night')).getByRole('button', { name: 'Book' })).toBeEnabled();
    expect(within(await cardFor('Sold Out Show')).getByRole('button', { name: 'Sold out' })).toBeDisabled();
    expect(within(await cardFor('Already Started')).getByRole('button', { name: 'Started' })).toBeDisabled();
  });
});

describe('the booking dialog', () => {
  /** Serves the list (seats as given on each load) and records every booking request. */
  function serveEvents(...seatsPerLoad: number[]) {
    const bookings: { eventId: string; body: unknown; auth: string | null }[] = [];
    let loads = 0;
    server.use(
      http.get('/api/events', () => {
        const seats = seatsPerLoad[Math.min(loads, seatsPerLoad.length - 1)]!;
        loads += 1;
        return HttpResponse.json({ events: [anEvent({ seatsAvailable: seats })] });
      }),
      http.post('/api/events/:id/book', async ({ params, request }) => {
        bookings.push({
          eventId: String(params.id),
          body: await request.json(),
          auth: request.headers.get('Authorization'),
        });
        return HttpResponse.json(
          { booking: { id: 'b1', eventId: params.id, tickets: 3, totalPrice: 7500, status: 'CONFIRMED' } },
          { status: 201 },
        );
      }),
    );
    return bookings;
  }

  async function openDialogFor(name: string) {
    const user = userEvent.setup();
    await user.click(within(await cardFor(name)).getByRole('button', { name: 'Book' }));
    return { user, dialog: screen.getByRole('dialog', { name: `Book ${name}` }) };
  }

  it('books the chosen number of tickets, confirms, and refreshes the seats left', async () => {
    signInAs('USER');
    const bookings = serveEvents(120, 117);
    renderRoutes(routes);

    const { user, dialog } = await openDialogFor('Jazz Night');
    const tickets = within(dialog).getByLabelText('Tickets');
    expect(tickets).toHaveValue(1);
    expect(tickets).toHaveFocus();
    expect(within(dialog).getByText('$25.00 × 1')).toBeInTheDocument();

    await user.clear(tickets);
    await user.type(tickets, '3');
    expect(within(dialog).getByText('$75.00')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await screen.findByText('Booked 3 tickets for Jazz Night.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('117 seats left')).toBeInTheDocument();
    expect(bookings).toEqual([{ eventId: 'e1', body: { tickets: 3 }, auth: expect.stringMatching(/^Bearer .+/) }]);
  });

  it('keeps the dialog open with the reason when the API refuses the booking', async () => {
    signInAs('USER');
    serveEvents(5);
    server.use(
      http.post('/api/events/:id/book', () =>
        HttpResponse.json(
          { error: { code: 'BUSINESS_RULE_VIOLATION', message: 'Only 2 seats are left for this event' } },
          { status: 422 },
        ),
      ),
    );
    renderRoutes(routes);

    const { user, dialog } = await openDialogFor('Jazz Night');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Only 2 seats are left for this event');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('does not send a quantity outside 1 to the seats left', async () => {
    signInAs('USER');
    const bookings = serveEvents(4);
    renderRoutes(routes);

    const { user, dialog } = await openDialogFor('Jazz Night');
    const tickets = within(dialog).getByLabelText('Tickets');
    for (const quantity of ['5', '0', '1.5']) {
      await user.clear(tickets);
      await user.type(tickets, quantity);
      await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

      expect(within(dialog).getByText('Choose between 1 and 4 tickets.')).toBeInTheDocument();
      expect(tickets).toHaveAttribute('aria-invalid', 'true');
    }
    expect(bookings).toEqual([]);
  });

  it('closes without booking on Cancel or Escape', async () => {
    signInAs('USER');
    const bookings = serveEvents(120);
    renderRoutes(routes);

    const first = await openDialogFor('Jazz Night');
    await first.user.click(within(first.dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const second = await openDialogFor('Jazz Night');
    await second.user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bookings).toEqual([]);
  });
});
