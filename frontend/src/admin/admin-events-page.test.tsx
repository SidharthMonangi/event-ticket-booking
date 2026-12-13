import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { EventSummary } from '../events/events-api';
import { anEvent } from '../test/fixtures';
import { renderRoutes } from '../test/render';
import { server } from '../test/server';
import { signInAs } from '../test/session';
import { AdminEventsPage } from './admin-events-page';

const routes = [{ path: '/admin', element: <AdminEventsPage /> }];

/** A tiny in-memory events API: the list reflects whatever the page changed. */
function serveEvents(initial: EventSummary[]) {
  const events = [...initial];
  const requests: { method: string; path: string; body: unknown; auth: string | null }[] = [];
  const record = async (request: Request) => {
    const body = request.method === 'DELETE' ? undefined : await request.clone().json();
    requests.push({ method: request.method, path: new URL(request.url).pathname, body, auth: request.headers.get('Authorization') });
    return body as Record<string, unknown>;
  };
  server.use(
    http.get('/api/events', () => HttpResponse.json({ events })),
    http.post('/api/events', async ({ request }) => {
      const body = await record(request);
      const event = { ...(body as Omit<EventSummary, 'id'>), id: `new-${events.length}` };
      events.push(event);
      return HttpResponse.json({ event }, { status: 201 });
    }),
    http.put('/api/events/:id', async ({ params, request }) => {
      const body = await record(request);
      const index = events.findIndex((e) => e.id === params.id);
      events[index] = { ...events[index]!, ...body };
      return HttpResponse.json({ event: events[index] });
    }),
  );
  return { events, requests };
}

const rowFor = async (name: string) => (await screen.findByText(name)).closest('tr') as HTMLElement;

async function openNewEventDialog() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'New event' }));
  return { user, dialog: screen.getByRole('dialog', { name: 'New event' }) };
}

async function fillEventForm(user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement) {
  const field = (label: string) => within(dialog).getByLabelText(label);
  await user.type(field('Event code'), 'ROCK-2031');
  await user.type(field('Name'), 'Rock Festival');
  await user.type(field('Venue'), 'Riverside Park');
  await user.selectOptions(field('Category'), 'Sports');
  // jsdom has no picker for datetime-local, so set the complete value the way a picker would.
  fireEvent.change(field('Date and time'), { target: { value: '2031-07-04T18:00' } });
  await user.type(field('Ticket price ($)'), '49.99');
  await user.type(field('Seats'), '500');
}

describe('AdminEventsPage', () => {
  it('lists upcoming events with their code, seats and actions', async () => {
    signInAs('ADMIN');
    serveEvents([anEvent(), anEvent({ id: 'e2', name: 'Sold Out Show', eventCode: 'SOLD-1', seatsAvailable: 0 })]);

    renderRoutes(routes, '/admin');

    const jazz = within(await rowFor('Jazz Night'));
    expect(jazz.getByText('JAZZ-2030')).toBeInTheDocument();
    expect(jazz.getByText('120')).toBeInTheDocument();
    expect(jazz.getByText('$25.00')).toBeInTheDocument();
    for (const action of ['Edit', 'Add seats', 'Delete']) {
      expect(jazz.getByRole('button', { name: action })).toBeInTheDocument();
    }
    expect(within(await rowFor('Sold Out Show')).getByText('0')).toBeInTheDocument();
  });

  it('says when there are no upcoming events, still offering to create one', async () => {
    signInAs('ADMIN');
    serveEvents([]);

    renderRoutes(routes, '/admin');

    expect(await screen.findByText('No upcoming events')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New event' })).toBeInTheDocument();
  });
});

describe('creating an event', () => {
  it('creates the event from the dialog, confirms, and lists it', async () => {
    signInAs('ADMIN');
    const { requests } = serveEvents([anEvent()]);
    renderRoutes(routes, '/admin');

    const { user, dialog } = await openNewEventDialog();
    await fillEventForm(user, dialog);
    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('Created Rock Festival.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await rowFor('Rock Festival')).toBeInTheDocument();
    expect(requests).toEqual([
      {
        method: 'POST',
        path: '/api/events',
        auth: expect.stringMatching(/^Bearer .+/),
        body: {
          eventCode: 'ROCK-2031',
          name: 'Rock Festival',
          venue: 'Riverside Park',
          category: 'sports',
          dateTime: new Date(2031, 6, 4, 18, 0).toISOString(),
          ticketPrice: 4999,
          seatsAvailable: 500,
        },
      },
    ]);
  });

  it("puts the API's field errors on their fields, and a duplicate code on Event code", async () => {
    signInAs('ADMIN');
    serveEvents([]);
    let attempts = 0;
    server.use(
      http.post('/api/events', () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json(
              {
                error: {
                  code: 'VALIDATION_ERROR',
                  message: 'Invalid request body',
                  details: [{ path: 'eventCode', message: 'Event code must be 3-20 letters, digits or hyphens' }],
                },
              },
              { status: 400 },
            )
          : HttpResponse.json({ error: { code: 'CONFLICT', message: 'Event code is already in use' } }, { status: 409 });
      }),
    );
    renderRoutes(routes, '/admin');

    const { user, dialog } = await openNewEventDialog();
    await fillEventForm(user, dialog);
    const code = within(dialog).getByLabelText('Event code');

    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));
    expect(await within(dialog).findByText('Event code must be 3-20 letters, digits or hyphens')).toBeInTheDocument();
    expect(code).toHaveAttribute('aria-invalid', 'true');

    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));
    expect(await within(dialog).findByText('Event code is already in use')).toBeInTheDocument();
    expect(code).toHaveAttribute('aria-invalid', 'true');
  });

  it('flags a price it cannot read without sending anything', async () => {
    signInAs('ADMIN');
    const { requests } = serveEvents([]);
    renderRoutes(routes, '/admin');

    const { user, dialog } = await openNewEventDialog();
    await fillEventForm(user, dialog);
    const price = within(dialog).getByLabelText('Ticket price ($)');
    await user.clear(price);
    await user.type(price, '1.999');
    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));

    expect(within(dialog).getByText('Enter a price such as 25 or 19.99.')).toBeInTheDocument();
    expect(requests).toEqual([]);
  });
});

describe('editing an event', () => {
  it('saves changes from a prefilled dialog, never sending seats', async () => {
    signInAs('ADMIN');
    const { requests } = serveEvents([anEvent()]);
    renderRoutes(routes, '/admin');
    const user = userEvent.setup();

    await user.click(within(await rowFor('Jazz Night')).getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Jazz Night' });
    const name = within(dialog).getByLabelText('Name');
    const price = within(dialog).getByLabelText('Ticket price ($)');
    expect(name).toHaveValue('Jazz Night');
    expect(price).toHaveValue('25.00');
    expect(within(dialog).queryByLabelText('Seats')).not.toBeInTheDocument();

    await user.clear(name);
    await user.type(name, 'Jazz Night Live');
    await user.clear(price);
    await user.type(price, '30');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Saved Jazz Night Live.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await rowFor('Jazz Night Live')).toBeInTheDocument();
    expect(requests).toEqual([
      {
        method: 'PUT',
        path: '/api/events/e1',
        auth: expect.stringMatching(/^Bearer .+/),
        body: {
          eventCode: 'JAZZ-2030',
          name: 'Jazz Night Live',
          venue: 'Blue Note Hall',
          category: 'concert',
          dateTime: '2030-06-01T19:00:00.000Z',
          ticketPrice: 3000,
        },
      },
    ]);
  });
});
