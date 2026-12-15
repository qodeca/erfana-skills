# Requirements

## Functional requirements

- **FR-01** An employee books a room by choosing a room, a date, a start time and a duration. Durations go from 30 minutes to 4 hours in 30-minute steps.
- **FR-02** A booking starts at or after 08:00 and ends at or before 20:00.
- **FR-03** A booking that overlaps an existing booking of the same room is refused with "This room is already booked from <start> to <end>", and up to three free rooms for the same slot are suggested.
- **FR-04** The organiser can cancel their booking until its start time. Cancelling frees the room at once. For 10 seconds after cancelling, an "Undo" link restores the booking if the room is still free.
- **FR-05** Bookings can be made at most 14 days ahead.
- **FR-06** The employee enters the number of attendees. Rooms with fewer seats than attendees are not offered, and a request for such a room is refused with "<room> seats <n> people".

## Non-functional requirements

- **NFR-01** Browsers: the latest two versions of Chrome, Firefox, Safari and Edge on desktop; Safari on iOS 17 or later; Chrome on Android 13 or later.
- **NFR-02** Accessibility: WCAG 2.2 level AA. The time and duration pickers work with the keyboard alone.
