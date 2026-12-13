import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderRoutes } from '../test/render';
import { server } from '../test/server';
import { signInAs } from '../test/session';
import type { MyBooking } from './bookings-api';
import { MyBookingsPage } from './my-bookings-page';

const routes = [
  { path: '/bookings', element: <MyBookingsPage /> },
  { path: '/', element: <h1>Events</h1> },
];

function aBooking(overrides: Partial<MyBooking> = {}): MyBooking {
  return {
    id: 'b1',
    tickets: 3,
    totalPrice: 7500,
    bookedAt: '2030-01-10T12:00:00.000Z',
    status: 'CONFIRMED',
    cancellable: true,
    event: {
      id: 'e1',
      eventCode: 'JAZZ-2030',
      name: 'Jazz Night',
      venue: 'Blue Note Hall',
      category: 'concert',
      dateTime: '2030-06-01T19:00:00.000Z',
    },
    ...overrides,
  };
}

const rowFor = async (name: string) =>
  (await screen.findByRole('heading', { name })).closest('article') as HTMLElement;

describe('MyBookingsPage', () => {
  it("lists the user's bookings with tickets, total paid and status, asking with their token", async () => {
    signInAs('USER');
    let auth: string | null = null;
    server.use(
      http.get('/api/bookings/me', ({ request }) => {
        auth = request.headers.get('Authorization');
        return HttpResponse.json({
          bookings: [
            aBooking(),
            aBooking({
              id: 'b2',
              tickets: 1,
              totalPrice: 19900,
              status: 'CANCELLED',
              cancellable: false,
              event: { ...aBooking().event, id: 'e2', name: 'TypeScript Summit' },
            }),
          ],
        });
      }),
    );

    renderRoutes(routes, '/bookings');

    expect(screen.getByRole('status')).toHaveTextContent('Loading your bookings');
    const jazz = within(await rowFor('Jazz Night'));
    expect(jazz.getByText('3 tickets')).toBeInTheDocument();
    expect(jazz.getByText('$75.00')).toBeInTheDocument();
    expect(jazz.getByText('Confirmed')).toBeInTheDocument();
    expect(jazz.getByText('Blue Note Hall')).toBeInTheDocument();
    expect(jazz.getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();

    const summit = within(await rowFor('TypeScript Summit'));
    expect(summit.getByText('1 ticket')).toBeInTheDocument();
    expect(summit.getByText('$199.00')).toBeInTheDocument();
    expect(summit.getByText('Cancelled')).toBeInTheDocument();
    expect(summit.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();

    expect(auth).toMatch(/^Bearer .+/);
  });

  it('offers no cancel for a confirmed booking whose event has started', async () => {
    signInAs('USER');
    server.use(
      http.get('/api/bookings/me', () =>
        HttpResponse.json({ bookings: [aBooking({ cancellable: false })] }),
      ),
    );

    renderRoutes(routes, '/bookings');

    const row = within(await rowFor('Jazz Night'));
    expect(row.getByText('Confirmed')).toBeInTheDocument();
    expect(row.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });

  it('points to the events page when there are no bookings yet', async () => {
    signInAs('USER');
    server.use(http.get('/api/bookings/me', () => HttpResponse.json({ bookings: [] })));

    renderRoutes(routes, '/bookings');

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Browse events' }));
    expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument();
  });

  it('shows a load failure with a retry', async () => {
    signInAs('USER');
    let calls = 0;
    server.use(
      http.get('/api/bookings/me', () => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : HttpResponse.json({ bookings: [aBooking()] });
      }),
    );

    renderRoutes(routes, '/bookings');

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
  });
});

describe('cancelling a booking', () => {
  /** Serves the list (confirmed, then cancelled once a cancel went through) and records cancels. */
  function serveBookings() {
    const cancels: { id: string; auth: string | null }[] = [];
    server.use(
      http.get('/api/bookings/me', () =>
        HttpResponse.json({
          bookings: [
            cancels.length === 0 ? aBooking() : aBooking({ status: 'CANCELLED', cancellable: false }),
          ],
        }),
      ),
      http.post('/api/bookings/:id/cancel', ({ params, request }) => {
        cancels.push({ id: String(params.id), auth: request.headers.get('Authorization') });
        return HttpResponse.json({ booking: { id: params.id, status: 'CANCELLED' } });
      }),
    );
    return cancels;
  }

  async function askToCancel() {
    const user = userEvent.setup();
    await user.click(within(await rowFor('Jazz Night')).getByRole('button', { name: 'Cancel booking' }));
    return { user, dialog: screen.getByRole('dialog', { name: 'Cancel this booking?' }) };
  }

  it('cancels after confirmation, says so, and shows the booking as cancelled', async () => {
    signInAs('USER');
    const cancels = serveBookings();
    renderRoutes(routes, '/bookings');

    const { user, dialog } = await askToCancel();
    expect(dialog).toHaveTextContent('3 tickets for Jazz Night');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByText('Cancelled your 3 tickets for Jazz Night.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const row = within(await rowFor('Jazz Night'));
    expect(await row.findByText('Cancelled')).toBeInTheDocument();
    expect(row.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(cancels).toEqual([{ id: 'b1', auth: expect.stringMatching(/^Bearer .+/) }]);
  });

  it('keeps the dialog open with the reason when the API refuses', async () => {
    signInAs('USER');
    serveBookings();
    server.use(
      http.post('/api/bookings/:id/cancel', () =>
        HttpResponse.json(
          { error: { code: 'BUSINESS_RULE_VIOLATION', message: 'This event has already started' } },
          { status: 422 },
        ),
      ),
    );
    renderRoutes(routes, '/bookings');

    const { user, dialog } = await askToCancel();
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('This event has already started');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('leaves the booking alone on "Keep booking"', async () => {
    signInAs('USER');
    const cancels = serveBookings();
    renderRoutes(routes, '/bookings');

    const { user, dialog } = await askToCancel();
    await user.click(within(dialog).getByRole('button', { name: 'Keep booking' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cancels).toEqual([]);
  });
});
