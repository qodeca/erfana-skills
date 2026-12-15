# Acceptance criteria

| ID | Tests | Criterion |
|----|-------|-----------|
| 001-AC-001 | 001-FR-001 | Given room `borealis` is free, when an organizer books 10:00–11:00 tomorrow, then the answer is the booking with a new id and status `confirmed`. |
| 001-AC-002 | 001-FR-002 | Given a request with end 10:00 and start 11:00, when it is sent, then it fails with `INVALID_RANGE`; the same for a missing or unparseable time. |
| 001-AC-003 | 001-FR-003 | Given a request for 09:00–13:30, when it is sent, then it fails with `DURATION_LIMIT`; 09:00–13:00 succeeds. |
| 001-AC-004 | 001-FR-004 | Given a confirmed 10:00–11:00 booking, when 10:30–11:30 is requested for the same room, then it fails with `CONFLICT`. |
| 001-AC-005 | 001-FR-005 | Given a confirmed 10:00–11:00 booking, when 11:00–12:00 is requested for the same room, then it is created. |
| 001-AC-006 | 001-FR-006 | Given room id `zenith` does not exist, when it is booked, then the request fails with `ROOM_NOT_FOUND`. |
| 001-AC-007 | 001-FR-007 | Given room `atlas` holds 4, when an organizer books it with 4 attendees, then it fails with `CAPACITY`; with 3 attendees it succeeds. |
| 001-AC-008 | 001-FR-008 | Given the time is 12:00, when a booking starting at 11:00 today is requested, then it fails with `PAST_START`. |
| 001-AC-009 | 001-FR-009 | Given today, when a booking 91 days ahead is requested, then it fails with `TOO_FAR_AHEAD`; 89 days ahead succeeds. |
| 001-AC-010 | 001-FR-010 | Given an attendee `bob@`, when the booking is requested, then it fails with `INVALID_EMAIL`. |
| 001-AC-011 | 001-FR-011 | Given a confirmed booking, when its organizer cancels it, then its status is `cancelled` and the same period can be booked again. |
| 001-AC-012 | 001-FR-012 | Given a booking by Ann, when Bob asks to cancel it, then the request fails with `FORBIDDEN` and the booking stays `confirmed`. |
| 001-AC-013 | 001-FR-013 | Given a cancelled booking, when its organizer cancels it again, then the request fails with `ALREADY_CANCELLED`. |
| 001-AC-014 | 001-FR-014 | Given no booking `b-404`, when it is cancelled or checked in to, then the request fails with `NOT_FOUND`. |
| 001-AC-015 | 001-FR-015 | Given bookings at 14:00 and 09:00 on one date, when the room's list is read, then 09:00 comes first. |
| 001-AC-016 | 001-FR-016 | Given one confirmed and one cancelled booking on a date, when the list is read without the flag it shows one; with `includeCancelled=true` it shows both. |
| 001-AC-017 | 001-FR-017 | Given a 10:00–11:00 booking, when free slots are read, then 20 slots from 08:00 to 18:00 are listed minus 10:00 and 10:30. |
| 001-AC-018 | 001-FR-018 | Given `minCapacity=10`, when rooms are listed, then only `cygnus` and `dorado` are returned. |
| 001-AC-019 | 001-FR-019 | Given `equipment=projector`, when rooms are listed, then `atlas` is not returned. |
| 001-AC-020 | 001-FR-020 | Given `weeks: 4`, when a booking is requested, then 4 bookings one week apart are created; `weeks: 13` fails with `INVALID_RECURRENCE`. |
| 001-AC-021 | 001-FR-021 | Given the third week is already taken, when a 4-week series is requested, then it fails with `CONFLICT` and no booking of the series exists. |
| 001-AC-022 | 001-FR-022 | Given a new booking, when it is created, then the outbox holds one `booking-confirmed` message to the organizer. |
| 001-AC-023 | 001-FR-023 | Given a booking with two attendees, when it is cancelled, then the outbox holds three `booking-cancelled` messages. |
| 001-AC-024 | 001-FR-024 | Given a booking starting in 10 minutes, when the reminder check runs twice, then exactly one `booking-reminder` is queued. |
| 001-AC-025 | 001-FR-025 | Given a booking that started 12 minutes ago, when the organizer checks in, then it fails with `CHECKIN_WINDOW`; at 5 minutes it succeeds. |
| 001-AC-026 | 001-FR-026 | Given a booking that started 11 minutes ago with no check-in, when the minute job runs, then the booking is `released` and an audit entry with actor `system` exists. |
| 001-AC-027 | 001-FR-027 | Given a booking that was created and cancelled, when its audit entries are read by id, then there are two, `create` then `cancel`. |
| 001-AC-028 | 001-FR-028 | Given three bookings in May, when May is exported, then the CSV has the header line and three rows. |
| 001-AC-029 | 001-FR-029 | Given a booking in room "Dorado, east wing", when it is exported, then the room field is written as `"Dorado, east wing"`. |
| 001-AC-030 | 001-FR-030 | Given a valid body, when `POST /bookings` is called, then the status is 201 and the body is the booking. |
| 001-AC-031 | 001-FR-031 | Given a confirmed booking, when its organizer calls `DELETE /bookings/{id}`, then the status is 204. |
| 001-AC-032 | 001-FR-032 | Given a booking on 2026-05-04, when `GET /rooms/borealis/bookings?date=2026-05-04` is called, then the booking is in the JSON list. |
| 001-AC-033 | 001-NFR-001 | Given a conflicting request, when it is sent through the API, then the status is 409 and the body is `{"error":"CONFLICT"}`. |
| 001-AC-034 | 001-NFR-002 | Given no `X-Api-Key` header, when any endpoint is called, then the status is 401. |
| 001-AC-035 | 001-NFR-003 | Given the key check, when it is reviewed, then it uses a constant-time comparison. |
| 001-AC-036 | 001-NFR-004 | Given a save, when it runs, then the data is written to a temporary file that is renamed over the data file. |
| 001-AC-037 | 001-NFR-005 | Given a created booking, when the data file is read, then the audit entry's actor is a 64-character hex hash, not the email. |
| 001-AC-038 | 001-NFR-006 | Given a 70 KB body, when `POST /bookings` is called, then the status is 413 and nothing is stored. |
| 001-AC-039 | 001-NFR-007 | Given a booking sent with a `+02:00` offset, when it is stored, then its times end in `Z`. |
| 001-AC-040 | 001-NFR-008 | Given one request, when it completes, then one JSON log line with method, path, status, and `ms` is written. |

## Definition of done

- Every criterion above passes against the running service.
- The data file of a test run holds no plain-text email in the audit trail.
- The facilities team has opened one export in their spreadsheet tool.
