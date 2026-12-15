# Requirements

## Functional requirements

| ID | Requirement | Priority | Traces to |
|----|-------------|----------|-----------|
| 001-FR-001 | The service shall create a booking from a room id, an organizer email, a start and an end time, and return it with a new unique id and status `confirmed`. | Must | 001-UC-001 |
| 001-FR-002 | The service shall reject a booking whose start or end is missing or unparseable, or whose end is not after its start, with error `INVALID_RANGE`. | Must | 001-UC-001 |
| 001-FR-003 | The service shall reject a booking longer than 4 hours with error `DURATION_LIMIT`. | Must | 001-UC-001 |
| 001-FR-004 | The service shall reject a booking that overlaps a confirmed booking of the same room with error `CONFLICT`. | Must | 001-UC-001 |
| 001-FR-005 | A booking that starts exactly when another booking of the same room ends (back to back) shall be accepted; touching is not overlapping. | Must | 001-UC-001 |
| 001-FR-006 | The service shall reject a booking for a room id it does not know with error `ROOM_NOT_FOUND`. | Must | 001-UC-001 |
| 001-FR-007 | The service shall reject a booking whose attendees plus the organizer exceed the room's capacity with error `CAPACITY`. | Must | 001-UC-001 |
| 001-FR-008 | The service shall reject a booking that starts in the past with error `PAST_START`. | Must | 001-UC-001 |
| 001-FR-009 | The service shall reject a booking that starts more than 90 days ahead with error `TOO_FAR_AHEAD`. | Should | 001-UC-001 |
| 001-FR-010 | The service shall reject a booking whose organizer email or any attendee email is not a valid address with error `INVALID_EMAIL`. | Must | 001-UC-001 |
| 001-FR-011 | The organizer shall be able to cancel a booking; its status becomes `cancelled` and the room is free again for that period. | Must | 001-UC-002 |
| 001-FR-012 | Only the booking's organizer may cancel it; anyone else gets error `FORBIDDEN` and the booking is unchanged. | Must | 001-UC-002 |
| 001-FR-013 | Cancelling a booking that is already cancelled shall fail with error `ALREADY_CANCELLED`. | Should | 001-UC-002 |
| 001-FR-014 | Cancelling or checking in to a booking id that does not exist shall fail with error `NOT_FOUND`. | Must | 001-UC-002 |
| 001-FR-015 | The service shall list a room's bookings for one date, sorted by start time. | Must | 001-UC-003 |
| 001-FR-016 | The list shall leave out cancelled and released bookings unless the caller asks for them with `includeCancelled=true`. | Should | 001-UC-003 |
| 001-FR-017 | The service shall list a room's free 30-minute slots for one date between 08:00 and 18:00 UTC; a slot is free when no confirmed booking overlaps it. | Should | 001-UC-003 |
| 001-FR-018 | The room list shall be filterable by minimum capacity. | Should | 001-UC-003 |
| 001-FR-019 | The room list shall be filterable by one piece of equipment (for example `projector`). | Could | 001-UC-003 |
| 001-FR-020 | The service shall create a weekly series of 1 to 12 occurrences from one request (`weeks`); each occurrence is checked like a single booking (001-FR-002 to 001-FR-010), and a count outside 1 to 12 fails with `INVALID_RECURRENCE`. | Should | 001-UC-001 |
| 001-FR-021 | A weekly series is all or nothing: if any occurrence conflicts, no occurrence is created and the request fails with `CONFLICT`. | Should | 001-UC-001 |
| 001-FR-022 | Creating a booking shall queue a `booking-confirmed` message to the organizer. | Must | 001-UC-001 |
| 001-FR-023 | Cancelling a booking shall queue a `booking-cancelled` message to the organizer and to every attendee. | Must | 001-UC-002 |
| 001-FR-024 | The service shall queue one `booking-reminder` message to the organizer when a confirmed booking starts within the next 15 minutes, and never a second one for the same booking. | Should | 001-UC-004 |
| 001-FR-025 | The organizer shall be able to check in from the booking's start until 10 minutes after it; outside that window the check-in fails with `CHECKIN_WINDOW`. | Must | 001-UC-004 |
| 001-FR-026 | A confirmed booking with no check-in by 10 minutes after its start shall be released automatically: its status becomes `released`, the room is free, and the release is audited with actor `system`. The check runs every minute. | Must | 001-UC-004 |
| 001-FR-027 | Every create, cancel, and release shall add an audit entry with the action, the actor, the booking id, and the time; the entries for one booking can be retrieved by its id. | Must | 001-UC-005 |
| 001-FR-028 | Facilities shall be able to export the bookings whose start falls in a date range as CSV with the header `id,room,organizer,start,end,status`, one row per booking. | Should | 001-UC-005 |
| 001-FR-029 | CSV fields that contain a comma, a double quote, or a line break shall be quoted as RFC 4180 requires, with inner quotes doubled. | Must | 001-UC-005 |
| 001-FR-030 | `POST /bookings` shall create a booking (or a series when `weeks` is given) and answer 201 with the created booking or bookings as JSON. | Must | 001-UC-001 |
| 001-FR-031 | `DELETE /bookings/{id}` shall cancel the booking for the requester named in the `X-Requester` header and answer 204. | Must | 001-UC-002 |
| 001-FR-032 | `GET /rooms/{roomId}/bookings?date=YYYY-MM-DD[&includeCancelled=true]` shall return the list of 001-FR-015 and 001-FR-016 as JSON. | Must | 001-UC-003 |

## Non-functional requirements

| ID | Category | Requirement | Metric | Measurement |
|----|----------|-------------|--------|-------------|
| 001-NFR-001 | Interoperability | Every error answer is JSON `{"error": "<CODE>"}` with this status: 400 for validation errors (`INVALID_RANGE`, `DURATION_LIMIT`, `CAPACITY`, `PAST_START`, `TOO_FAR_AHEAD`, `INVALID_EMAIL`, `INVALID_RECURRENCE`, `CHECKIN_WINDOW`, `ALREADY_CANCELLED`), 403 for `FORBIDDEN`, 404 for `NOT_FOUND` and `ROOM_NOT_FOUND`, 409 for `CONFLICT`. | Status per code as listed | Request each error through the API |
| 001-NFR-002 | Security | Every request must carry the shared key in `X-Api-Key`; a request without it, or with a wrong key, gets 401 and nothing else happens. | 401 on missing or wrong key | API request without the header |
| 001-NFR-003 | Security | The key comparison takes the same time whatever the given key, so the key cannot be guessed by timing. | Constant-time comparison | Code review of the comparison |
| 001-NFR-004 | Reliability | The data file is never left half written: each save writes a temporary file and renames it over the data file. | No partial file after a crash during save | Code review; kill test |
| 001-NFR-005 | Privacy | The audit trail never stores an email in plain text: the actor is stored as its SHA-256 hash. | No plain email in audit entries | Inspect the data file after a create |
| 001-NFR-006 | Robustness | A request body larger than 64 KB is refused with 413 and is not processed. | 413 above 65,536 bytes | Send a 70 KB body |
| 001-NFR-007 | Data | All stored times are UTC ISO 8601 strings with a `Z` suffix. | Format of stored times | Inspect the data file |
| 001-NFR-008 | Observability | Each request is logged as one JSON line on standard output with method, path, status, and duration in milliseconds. | One line per request | Read the log after a request |

## Naming contracts

| Name | Category | Where |
|------|----------|-------|
| `createService` | function | `src/bookings.js` |
| `createServer` | function | `src/server.js` |
| `X-Api-Key`, `X-Requester` | HTTP headers | API |
| `confirmed`, `cancelled`, `released` | booking status values | data file |
| `booking-confirmed`, `booking-cancelled`, `booking-reminder` | outbox templates | outbox |
