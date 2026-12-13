# Event Ticket Booking System

A full-stack app for browsing events and booking tickets, with an admin area for managing events. It was
built test-first: each behaviour has a failing-test commit followed by the commit that makes it pass,
so the Red → Green → Refactor cycle can be followed in the git history.

![Upcoming events](docs/screenshots/events.png)

- **Users** register, sign in, search upcoming events, book tickets, and cancel their own bookings
  before the event starts.
- **Admins** also create, edit and delete events, and add seats.

**Tests:** 293 passing (195 backend, 98 frontend), about 96% statement coverage. See the
[test report](docs/TEST_REPORT.md).

## Contents

- [Tech stack](#tech-stack)
- [Running it locally](#running-it-locally)
- [API](#api)
- [Business rules](#business-rules)
- [Design decisions](#design-decisions)
- [Trade-offs and next steps](#trade-offs-and-next-steps)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

## Tech stack

| Layer    | Choice |
| -------- | ------ |
| Backend  | Node 24, TypeScript (ESM), Express 5, Zod 4, Prisma 7, PostgreSQL 17, JWT (`jose`), `bcryptjs` |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS 4, React Router |
| Testing  | Vitest; supertest against a real Postgres (backend); Testing Library and MSW (frontend) |
| Tooling  | Docker Compose for the database, oxlint |

## Running it locally

**Prerequisites:** Node 24+, npm, and Docker.

### 1. Database

```bash
docker compose up -d
```

This starts Postgres 17 on **port 5433**, so it won't clash with a local Postgres on 5432. On first start
it creates two databases: `booking_dev` for the app and `booking_test` for the tests.

### 2. Backend (http://localhost:4000)

```bash
cd backend
cp .env.example .env        # then set JWT_SECRET and the ADMIN_* values
npm install
npm run db:generate         # generate the Prisma client
npm run db:migrate          # create the tables in booking_dev
npm run db:seed-admin       # create the first admin from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev
```

`.env.example` explains each variable. The server refuses to start if a variable is missing or invalid;
for example, `JWT_SECRET` must be at least 32 characters.

Public registration always creates a regular user, so an admin can only come from the seed script. You
can run it more than once: if the admin already exists, it does nothing. It refuses to promote an email
that already belongs to a regular user.

### 3. Frontend (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

In development, Vite forwards `/api` to the backend, so no API URL or CORS setup is needed.

### Tests

```bash
cd backend  && npm test     # unit + integration; rebuilds booking_test from the migrations first
cd frontend && npm test
```

Add `:coverage` (`npm run test:coverage`) for coverage reports. The frontend also has
`npm run lint`, `npm run typecheck` and `npm run build`.

## API

Every endpoint except register and login needs an `Authorization: Bearer <token>` header. Tokens last
one hour.

| Method | Path | Who | Notes |
| ------ | ---- | --- | ----- |
| POST | `/api/auth/register` | anyone | `{ name, email, password }` → 201 with the user (role USER) |
| POST | `/api/auth/login` | anyone | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | signed in | Upcoming events, soonest first |
| GET | `/api/events/search` | signed in | Optional filters: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` (prices in cents). Upcoming events only |
| POST | `/api/events` | admin | Create an event: `eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice` (cents), `seatsAvailable` |
| PUT | `/api/events/:id` | admin | Update everything except seats |
| DELETE | `/api/events/:id` | admin | 204; 409 if the event has bookings |
| POST | `/api/events/:id/add-seats` | admin | `{ seats }` |
| POST | `/api/events/:id/book` | signed in | `{ tickets }` → 201 with the booking |
| GET | `/api/bookings/me` | signed in | The caller's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | the booking's owner | Returns the seats to the event |

All errors have the same shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [{ "path": "tickets", "message": "…" }] } }
```

| Code | HTTP status |
| ---- | ----------- |
| `VALIDATION_ERROR` | 400 |
| `UNAUTHORIZED` | 401 |
| `FORBIDDEN` | 403 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `BUSINESS_RULE_VIOLATION` | 422 |
| `INTERNAL_ERROR` | 500 (no internal details are sent) |

## Business rules

Each rule is tested at the service level and again over HTTP. The
[test report](docs/TEST_REPORT.md#business-rules-and-the-tests-that-prove-them) maps every rule to its
tests.

- **Unique event codes.** Codes are trimmed and upper-cased, so ` jazz-27` and `JAZZ-27` count as the
  same code.
- **Tickets per booking** must be a whole number from 1 to the seats available.
- **Past events cannot be booked.** That includes an event starting at this exact moment.
- **`totalPrice` is fixed when the booking is made.** It is the ticket price at that moment × tickets,
  and a later price change doesn't affect it.
- **A booking is CONFIRMED or CANCELLED.**
- **Cancelling:** only the booking's owner can cancel (an admin can't either), only before the event
  starts, and only once. The seats go back to the event exactly once.

Decisions where the spec left room:

- **Deleting events:** an event that has bookings can't be deleted (409). One without bookings is
  deleted for good.
- **Event dates:** the date must be in the future when an event is created. On update, that check
  applies only if the date changes, so an admin can still fix a typo in an event that is about to start.
- **Seats via PUT:** PUT can't change seats. Seats are added through `add-seats`, so the seat count
  can't be accidentally set below what is already booked.
- **Listing and searching need a login.** Both show upcoming events only.
- **Money** is stored as integer cents, to avoid floating-point rounding.

## Design decisions

- **Feature folders with ports and adapters** (`auth/`, `events/`, `bookings/`). Each service depends
  on interfaces (repository, password hasher, token service, clock), never on Prisma or Express. Unit
  tests pass in-memory fakes, and a fake clock lets them set "now". Integration tests run the real
  adapters against Postgres.
- **The database prevents overselling.** Booking runs a conditional
  `UPDATE events SET seats_available = seats_available - n WHERE seats_available >= n AND date_time > now`
  in the same transaction as the insert. If two requests race, the second one updates zero rows and is
  rejected. A test fires 25 simultaneous requests at 10 seats and exactly 10 sell.
- **Cancelling twice can't return seats twice.** Cancel only switches a booking whose status is still
  `CONFIRMED`, so a second concurrent cancel changes nothing.
- **Deletes are guarded by the database.** The bookings foreign key is `ON DELETE RESTRICT`, so even if
  a booking lands while an event is being deleted, Postgres refuses the delete.
- **Validation happens once, at the edge.** Zod schemas check every request body and query. Services
  receive typed, already-normalised input.
- **Login gives the same error for an unknown email and a wrong password**, and still runs a password
  hash check for unknown emails. This makes it harder to discover which emails have accounts.
- **Frontend: the URL holds the search filters.** A search can be bookmarked, shared, and reached with
  the back button. Pages query by role and label in tests, which keeps them usable with a keyboard and
  screen reader. Dialogs trap focus, close on Escape, and return focus to the button that opened them.

## Trade-offs and next steps

- **No pagination.** The list and search endpoints return every matching upcoming event. With more
  data, they would need cursor pagination ordered by date.
- **Admins only see upcoming events.** The admin page uses the same list endpoint as users, so past
  events can't be viewed or tidied up from the UI.
- **Hard delete.** Soft delete (an `archivedAt` column) would keep a history and allow deleting events
  that have bookings by archiving them.
- **The "has the event started?" check for cancel runs just before the transaction**, not inside it. A
  cancel sent at the very moment an event starts could squeak through. Booking doesn't have this gap,
  because its time check is inside the conditional `UPDATE`.
- **Totals are 32-bit integers in cents**, so one booking is limited to about $21 million. That's more
  than enough here; `BigInt` would remove the limit.
- **JWT in `localStorage`, with no refresh tokens.** This is simple, and the token expires after an
  hour. A production app would use an httpOnly cookie and a refresh flow.
- **No end-to-end browser tests.** All flows were checked by hand against the running stack. A
  Playwright smoke test would be the next thing to add.

## Screenshots

| | |
| --- | --- |
| ![Sign in](docs/screenshots/login.png) | ![Booking dialog](docs/screenshots/book-dialog.png) |
| **Sign in** | **Booking dialog**: tickets limited to the seats left, with a running total |
| ![My bookings](docs/screenshots/my-bookings.png) | ![Admin: manage events](docs/screenshots/admin-events.png) |
| **My bookings**: only confirmed, upcoming bookings can be cancelled | **Admin**: edit, add seats, delete |
| ![Admin: new event](docs/screenshots/admin-new-event.png) | <img src="docs/screenshots/events-mobile.png" alt="Events on a phone" width="260"> |
| **Admin**: create an event | **Phone layout** |

## My AI Usage

<!-- To be written by Sidharth: which tools were used, for what, and how the output was reviewed. -->

The exported AI conversations are in [`prompts/`](prompts/).
