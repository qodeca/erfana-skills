# Use cases

## 001-UC-001: Book a room

- **Actor:** Organizer
- **Preconditions:** The organizer knows the room and the time.
- **Main flow:** 1. The organizer sends the room, time, and attendees. 2. The service checks the request. 3. The service stores the booking and queues a confirmation. 4. The service returns the booking.
- **Exception flows:** 2a. A check fails: the service returns the error code and stores nothing.
- **Postconditions:** The room is held for the period.
- **Traces:** 001-FR-001 to 001-FR-010, 001-FR-020 to 001-FR-022, 001-FR-030

## 001-UC-002: Cancel a booking

- **Actor:** Organizer
- **Preconditions:** A confirmed booking exists.
- **Main flow:** 1. The organizer asks to cancel. 2. The service checks the requester. 3. The service marks the booking cancelled and queues notices.
- **Exception flows:** 2a. Not the organizer: `FORBIDDEN`. 2b. Unknown id: `NOT_FOUND`.
- **Postconditions:** The room is free for the period.
- **Traces:** 001-FR-011 to 001-FR-014, 001-FR-023, 001-FR-031

## 001-UC-003: Find a room

- **Actor:** Organizer
- **Preconditions:** None.
- **Main flow:** 1. The organizer filters rooms. 2. The organizer views a room's bookings or free slots for a day.
- **Exception flows:** 1a. Unknown room: `ROOM_NOT_FOUND`.
- **Postconditions:** None.
- **Traces:** 001-FR-015 to 001-FR-019, 001-FR-032

## 001-UC-004: Use the room

- **Actor:** Organizer; the service's minute job
- **Preconditions:** A confirmed booking starts soon.
- **Main flow:** 1. The service sends a reminder 15 minutes ahead. 2. The organizer checks in.
- **Exception flows:** 2a. Nobody checks in within 10 minutes: the service releases the room.
- **Postconditions:** The room is in use or free again.
- **Traces:** 001-FR-024 to 001-FR-026

## 001-UC-005: Facilities reporting

- **Actor:** Facilities
- **Preconditions:** None.
- **Main flow:** 1. Facilities exports a date range as CSV. 2. Facilities reads a booking's audit entries.
- **Exception flows:** 1a. Invalid range: `INVALID_RANGE`.
- **Postconditions:** None.
- **Traces:** 001-FR-027 to 001-FR-029
