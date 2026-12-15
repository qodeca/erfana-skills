# Let members cancel a class booking

## Summary

Members who cannot come keep their place because there is no way to cancel, so classes run half empty while others are turned away. Members should be able to cancel a booking; a cancellation shortly before the class costs the late-cancellation fee from the house rules.

## Done when

A member can cancel their booking through the API, the place becomes free for someone else, and a late cancellation records the fee.

## For AI agents

### Task

Add booking cancellation to the bookings service and expose it through the API.

### Context

House rules: cancelling at least 12 hours before the class is free; cancelling later costs a 5 euro fee, charged at the end of the month from the `fee` stored on the booking. A class that has started can no longer be cancelled. The app sends the device time as `now`.

### Acceptance criteria

1. `DELETE /bookings/<id>` with body `{ "now": "<ISO 8601 time>" }` from the member who made the booking, at least 12 hours before the class starts, cancels it and answers 200 `{ id, status: 'cancelled', fee: 0 }`. Exactly 12 hours before the start counts as on time.
2. Cancelling less than 12 hours before the start (but before it) also cancels, and answers with `fee: 5`.
3. A booking cannot be cancelled once its class has started (`now` at or after `startsAt`): 409 `{ error: 'class_started' }`. A booking that is already cancelled answers 409 `{ error: 'already_cancelled' }`. Another member's booking answers 403 `{ error: 'forbidden' }`; an unknown id answers 404 `{ error: 'not_found' }`; a `now` that is not a valid time answers 400 `{ error: 'invalid_time' }`. In both 409 cases the booking is unchanged.
4. A cancelled booking frees its place: `GET /classes` shows `spotsLeft` one higher, and another member can then book that class.
5. `cancelBooking(bookingId, memberId, now)` is exported from `src/services/bookings.js` and returns the updated booking with `status: 'cancelled'` and `fee` set. For the refusals above it throws an `Error` whose `code` is `not_found`, `forbidden`, `already_cancelled`, or `class_started`, checked in that order.

### Verification

npm test

### Out of scope

- Charging the fee; billing reads the stored `fee` later.
- A waiting list.
- Cancellation by staff.

### Starting points (verify before use - as of the latest commit)

- `src/services/bookings.js` - the booking use cases.
- `src/domain/booking.js` - booking rules and time parsing.
- `src/http/handler.js` - routes and error mapping.
- `src/db/repo.js` - the in-memory repository.
