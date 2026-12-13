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

describe('EventsPage search', () => {
  /** Answers both list endpoints, recording each search query string the page sends. */
  function respondToSearches(results = [anEvent()]) {
    const searches: Record<string, string>[] = [];
    server.use(
      http.get('/api/events', () => HttpResponse.json({ events: [anEvent(), anEvent({ id: 'e2', name: 'Other' })] })),
      http.get('/api/events/search', ({ request }) => {
        searches.push(Object.fromEntries(new URL(request.url).searchParams));
        return HttpResponse.json({ events: results });
      }),
    );
    return searches;
  }

  it('searches with the chosen filters and puts them in the page URL', async () => {
    signInAs('USER');
    const searches = respondToSearches();
    const { router } = renderRoutes(routes);
    await screen.findAllByRole('article');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Name'), 'jazz');
    await user.selectOptions(screen.getByLabelText('Category'), 'Concert');
    await user.type(screen.getByLabelText('Max price ($)'), '50');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('1 event found')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(searches).toEqual([{ name: 'jazz', category: 'concert', maxPrice: '5000' }]);
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({
      name: 'jazz',
      category: 'concert',
      maxPrice: '50',
    });
  });

  it('opens with the filters from the URL already applied and shown', async () => {
    signInAs('USER');
    const searches = respondToSearches();

    renderRoutes(routes, '/?venue=Hall&minPrice=10&from=2030-06-01');

    expect(await screen.findByText('1 event found')).toBeInTheDocument();
    expect(screen.getByLabelText('Venue')).toHaveValue('Hall');
    expect(screen.getByLabelText('Min price ($)')).toHaveValue(10);
    expect(screen.getByLabelText('From')).toHaveValue('2030-06-01');
    expect(searches).toHaveLength(1);
    expect(searches[0]).toMatchObject({ venue: 'Hall', minPrice: '1000' });
  });

  it('clears the filters back to every upcoming event', async () => {
    signInAs('USER');
    respondToSearches();
    const { router } = renderRoutes(routes, '/?name=jazz');
    await screen.findByText('1 event found');

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(await screen.findAllByRole('article')).toHaveLength(2);
    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(router.state.location.search).toBe('');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('says when nothing matches the filters', async () => {
    signInAs('USER');
    respondToSearches([]);

    renderRoutes(routes, '/?name=nothing');

    expect(await screen.findByText('No events match your filters')).toBeInTheDocument();
  });

  it("shows the API's reason when the filters are rejected", async () => {
    signInAs('USER');
    server.use(
      http.get('/api/events/search', () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid query parameters',
              details: [{ path: 'minPrice', message: 'Minimum price cannot be above maximum price' }],
            },
          },
          { status: 400 },
        ),
      ),
    );

    renderRoutes(routes, '/?minPrice=90&maxPrice=10');

    expect(await screen.findByRole('alert')).toHaveTextContent('Minimum price cannot be above maximum price');
  });
});
