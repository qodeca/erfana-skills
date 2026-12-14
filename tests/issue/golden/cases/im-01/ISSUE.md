# Let members renew a loan

## Summary

Members ask at the desk to keep a book longer, and staff change the due date by hand. Members should be able to renew a loan themselves, within the library's rules: at most two renewals, and not once the book is overdue.

## Done when

A member can renew their own loan through the API, and the due date moves two weeks later.

## For AI agents

### Task

Add loan renewal to the loan service and expose it through the API.

### Context

Library policy: a renewal adds 14 days to the current due date, a loan can be renewed twice, and an overdue loan must be returned instead. Members renew from the self-service kiosk, which sends the kiosk's date as `today`.

### Acceptance criteria

1. `POST /loans/<id>/renew` with body `{ "today": "YYYY-MM-DD" }` from the member who holds the loan moves the due date 14 days past the current due date (not past `today`) and answers 200 with `{ id, dueDate, renewals }`. Example: loan `L1`, due `2026-03-15`, renewed on `2026-03-10`, answers `{ id: 'L1', dueDate: '2026-03-29', renewals: 1 }`.
2. A loan can be renewed at most twice. A third renewal answers 409 `{ error: 'renewal_limit' }` and leaves the loan unchanged.
3. A loan whose due date has passed (`today` later than the due date) cannot be renewed: 409 `{ error: 'overdue' }`, loan unchanged. Renewing on the due date itself is allowed.
4. A member renewing a loan held by someone else gets 403 `{ error: 'forbidden' }`; an unknown loan id gets 404 `{ error: 'not_found' }`.
5. `renewLoan(loanId, memberId, today)` is exported from `src/services/loans.js`. It returns the updated loan, and for the cases above throws an `Error` whose `code` is `not_found`, `forbidden`, `overdue`, or `renewal_limit`, checked in that order.

### Verification

npm test

### Out of scope

- Returning a loan.
- Fines for overdue books.
- Reservations that block a renewal.

### Starting points (verify before use - as of the latest commit)

- `src/services/loans.js` - the loan use cases.
- `src/domain/loan.js` - loan rules and date arithmetic.
- `src/http/handler.js` - routes and error mapping.
- `src/db/repo.js` - the in-memory repository.
