# Test report

Run on 14 December 2026 against commit `8d44200`, on Windows 11 with Node 24 and Postgres 17 in Docker.

| Suite    | Test files | Tests | Passed | Failed | Statements | Branches | Functions | Lines  |
| -------- | ---------: | ----: | -----: | -----: | ---------: | -------: | --------: | -----: |
| Backend  |         26 |   195 |    195 |      0 |     96.25% |   91.52% |      100% |    96% |
| Frontend |         14 |    98 |     98 |      0 |     96.46% |   94.09% |    97.22% | 97.99% |
| **Total**|     **40** |**293**|  **293**|  **0** |            |          |           |        |

Coverage is measured with V8. The backend excludes `src/server.ts` (it only starts the listener) and the generated Prisma client.

## How to reproduce

```bash
docker compose up -d                  # Postgres, with a separate booking_test database

cd backend
npm install
npm run test:coverage                 # migrates booking_test from scratch, then runs every test

cd ../frontend
npm install
npm run test:coverage
```

The backend suite never touches the development database. Before each run, its global setup drops the
`booking_test` schema and applies every migration. That way each run also proves the migrations build a
working database from nothing.

## How the tests are layered

### Backend

**Unit tests (9 files, 75 tests)** test each service against in-memory fakes for the repositories, the
password hasher, the token service and the clock. They need no database, and a test can set "now" to
any instant.

| File | Tests | What it pins down |
| ---- | ----: | ----------------- |
| `auth/auth-service.test.ts` | 8 | Register hashes the password and rejects duplicate emails; login gives the same answer for an unknown email and a wrong password |
| `auth/jwt-token-service.test.ts` | 9 | Tokens round-trip and expire after one hour; tokens signed with another secret, unsigned (`alg: none`), using another algorithm, or with no subject or an unknown role are rejected |
| `auth/authenticate.test.ts`, `auth/require-role.test.ts` | 8 | Missing, malformed or invalid tokens give 401; the wrong role gives 403 |
| `auth/seed-admin.test.ts` | 5 | Creates the first admin; running it again changes nothing; refuses to promote an existing regular user |
| `events/event-service.test.ts` | 18 | Codes are unique; the date must be in the future on create, and on update only if it changes; delete is refused when bookings exist |
| `bookings/booking-service.test.ts` | 16 | Every booking and cancellation rule (see below) |
| `config/env.test.ts` | 9 | The app refuses to start with a missing or weak `JWT_SECRET`, or an invalid URL or port |
| `shared/http/error-handler.test.ts` | 2 | Unexpected errors become a generic 500 without leaking details |

**Integration tests (17 files, 120 tests)** send real HTTP requests (supertest) through Express, Zod,
Prisma and Postgres. They cover every endpoint's status codes, its validation messages and the
`{ error: { code, message, details } }` shape.

| Area | Tests |
| ---- | ----: |
| Auth: register, login | 14 |
| Events: create, list, search, update, delete, add seats | 72 |
| Bookings: book, my bookings, cancel | 24 |
| Concurrency | 2 |
| Repositories against Postgres | 5 |
| Health, unknown routes, malformed JSON | 3 |

### Frontend

The frontend tests are component tests with Vitest, jsdom and Testing Library. They query the page by
role and label, the way a user or screen reader finds things. The network is mocked with MSW at the
`fetch` level. Any request a test did not expect fails that test, so a page cannot quietly call an
endpoint the test didn't account for.

| File | Tests | What it pins down |
| ---- | ----: | ----------------- |
| `app-routes.test.tsx` | 13 | Signed-out users are redirected to sign-in; regular users cannot reach the admin page; 404 page; one browser tab title per page |
| `auth/*` | 19 | Sign in, register with field errors from the API, the session survives a reload, route guards |
| `events/events-page.test.tsx` | 8 | Loading, empty, error and retry states; search filters live in the URL |
| `events/search-params.test.ts`, `events/format.test.ts` | 13 | Filters become API query strings (dollars to cents, local day boundaries); prices, dates, seat counts |
| `bookings/book-event.test.tsx` | 5 | The ticket count must be between 1 and the seats left; the API's refusal is shown in the dialog; past and sold-out events offer no Book button |
| `bookings/my-bookings-page.test.tsx` | 7 | Only cancellable bookings offer Cancel; after cancelling, the list refreshes |
| `admin/*` | 24 | Create, edit, delete (including the 409 when an event has bookings) and add seats; server errors appear on the matching field |
| `api/client.test.ts` | 6 | The bearer token is attached; API errors are turned into readable messages |
| `components/ui/modal.test.tsx` | 3 | Keyboard focus and page scroll stay inside an open dialog |

## Business rules and the tests that prove them

| Rule | Unit test | Integration test |
| ---- | --------- | ---------------- |
| Event codes are unique (trimmed and upper-cased) | `event-service` | `events-create`, `events-update`: 409 CONFLICT |
| Tickets must be between 1 and the seats available | `booking-service` (2 left, 1 left, exactly the remainder, sold out) | `bookings-book`: 400 for 0, negative or fractional tickets; 422 when too many |
| Past events cannot be booked | `booking-service` (already started, starts exactly now) | `bookings-book`: 422 |
| `totalPrice` is a snapshot taken at booking time | `booking-service` | `bookings-book`: the booked total is unchanged after an admin changes the ticket price |
| A booking is CONFIRMED or CANCELLED | `booking-service` | `bookings-cancel` |
| Only the owner can cancel (an admin cannot either) | `booking-service` | `bookings-cancel`: 403 |
| Cancelling is only allowed before the event starts | `booking-service` | `bookings-cancel`: 422 |
| A booking cannot be cancelled twice, and its seats come back exactly once | `booking-service` | `bookings-cancel`: second call gives 422; several cancels at once return the seats exactly once |
| Seats are never oversold | — | `bookings-concurrency`: 25 users book at once and exactly 10 seats sell; requests that each want more than is left never split the last seats |

Overselling is prevented in the database rather than in application code. The seat decrement is a
conditional `UPDATE … WHERE seats_available >= tickets AND date_time > now`, run in the same transaction
as the booking insert. If two requests race, the second one updates zero rows and is rejected.

## Known flakiness

- **Fixed:** `admin-events-page › deletes after confirmation and removes the row` failed about one run
  in three. It checked that the row was gone before the refreshed list had arrived. It now waits for the
  row to disappear (commit `6ece5c1`); the assertion itself did not change.
- **Seen once, not reproduced:** a Vitest worker crashed with Windows exit code `0xC0000409` while
  loading files. It did not involve any assertion, and re-running passed. If it comes back, the first
  thing to check is the Node and Vitest versions.

## What is not covered by automated tests

- **Layout at different screen widths.** jsdom does not lay pages out. I checked the layout by hand in
  a browser at 375px and 1280px.
- **An end-to-end browser test** running the real frontend against the real API. Every user flow was
  run by hand against the running stack: register, sign in, search, book, cancel, and as admin create,
  edit, add seats and delete, including the 409 on delete. A Playwright smoke test would be the next
  thing to add.
