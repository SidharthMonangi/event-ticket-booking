import { screen, within } from '@testing-library/react';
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
