# API

All routes need a signed-in staff session (cookie from POST /api/session).

| Method and path | Body | Result |
|---|---|---|
| POST /api/session | { email, password } | 204, sets the session cookie |
| POST /api/rooms | { name } | 201 { id } |
| DELETE /api/rooms/:id | | 204; also removes the room's bookings |
| GET /api/rooms/:id/slots?date=YYYY-MM-DD | | [{ start: "09:00", free: true }, ...], hourly 09:00-17:00 |
| POST /api/bookings | { roomId, date, start } | 201 { id }; 409 { error: "slot_taken" } when that room already has a booking at that date and start |
| GET /api/bookings/:id | | 200, or 404 once cancelled |
| DELETE /api/bookings/:id | | 204 |

Bookings are stored per room; one slot of one room can hold one booking.
