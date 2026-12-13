import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { anEvent } from '../test/fixtures';
import { renderRoutes } from '../test/render';
import { server } from '../test/server';
import { signInAs } from '../test/session';
import { EventsPage } from './events-page';

const routes = [{ path: '/', element: <EventsPage /> }];

describe('EventsPage', () => {
  it('shows a loading state, then a card per upcoming event, asking with the signed-in token', async () => {
    signInAs('USER');
    let auth: string | null = null;
    server.use(
      http.get('/api/events', async ({ request }) => {
        auth = request.headers.get('Authorization');
        await delay(20);
        return HttpResponse.json({
          events: [
            anEvent(),
            anEvent({
              id: 'e2',
              name: 'TypeScript Summit',
              category: 'conference',
              venue: 'Expo Centre',
              ticketPrice: 0,
              seatsAvailable: 1,
            }),
          ],
        });
      }),
    );

    renderRoutes(routes);

    expect(screen.getByRole('status')).toHaveTextContent('Loading events');
    const cards = await screen.findAllByRole('article');
    expect(cards).toHaveLength(2);

    const jazz = within(cards[0]!);
    expect(jazz.getByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(jazz.getByText('Concert')).toBeInTheDocument();
    expect(jazz.getByText('Blue Note Hall')).toBeInTheDocument();
    expect(jazz.getByText('$25.00')).toBeInTheDocument();
    expect(jazz.getByText('120 seats left')).toBeInTheDocument();
    expect(jazz.getByText(/Jun 1, 2030|Jun 2, 2030/)).toBeInTheDocument();

    const summit = within(cards[1]!);
    expect(summit.getByText('Free')).toBeInTheDocument();
    expect(summit.getByText('1 seat left')).toBeInTheDocument();

    expect(auth).toMatch(/^Bearer .+/);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('says so when there are no upcoming events', async () => {
    signInAs('USER');
    server.use(http.get('/api/events', () => HttpResponse.json({ events: [] })));

    renderRoutes(routes);

    expect(await screen.findByText('No upcoming events')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('shows the error with a retry that loads the events', async () => {
    signInAs('USER');
    let calls = 0;
    server.use(
      http.get('/api/events', () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'Database unavailable' } }, { status: 500 })
          : HttpResponse.json({ events: [anEvent()] });
      }),
    );

    renderRoutes(routes);

    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
