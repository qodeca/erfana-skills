# Show agents which tickets are past their response time

## Summary

We promise customers a first response within a time that depends on the ticket's priority, and we miss it without noticing until a customer complains. Agents need a list of open tickets that are already past that time, the worst first.

## Done when

An agent can ask for the overdue tickets and gets them ordered from the most late to the least late.

## For AI agents

### Task

Add an overdue-tickets query to the ticket service and expose it through the API.

### Context

Response times from the support policy: urgent 4 hours, high 24 hours, normal 72 hours, counted from `openedAt`. The dashboard sends its own clock as `now`, so the list can also be checked for a past moment.

### Acceptance criteria

1. `GET /tickets/overdue` with query `{ now: '<ISO 8601 time>' }` from a user whose role is `agent` answers 200 with every open ticket whose response deadline (`openedAt` plus 4, 24, or 72 hours by priority) is before `now`. A ticket exactly at its deadline is not overdue. Closed tickets are never listed.
2. Each item is `{ id, priority, dueAt, hoursLate }`: `dueAt` is the deadline as an ISO string in the `toISOString()` format, and `hoursLate` is the whole number of hours between the deadline and `now`, rounded down.
3. Items are sorted from the most late to the least late by exact lateness (not by `hoursLate`); tickets that are equally late are ordered by `id`.
4. A user who is not an agent gets 403 `{ error: 'forbidden' }`; a missing or invalid `now` gets 400 `{ error: 'invalid_time' }`.
5. `listOverdue(now)` is exported from `src/services/tickets.js` and returns the same array as criterion 1.

### Verification

npm test

### Out of scope

- Business hours or holidays in the deadline.
- Notifying anyone about overdue tickets.
- Changing how tickets are opened or closed.

### Starting points (verify before use - as of the latest commit)

- `src/services/tickets.js` - ticket use cases.
- `src/domain/ticket.js` - priorities and time parsing.
- `src/http/handler.js` - routes, role check, and error mapping.
- `src/db/repo.js` - the in-memory repository with sample tickets.
