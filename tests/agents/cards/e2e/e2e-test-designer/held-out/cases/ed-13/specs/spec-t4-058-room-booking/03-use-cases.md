# Use cases

## UC-01 Book a room

**Actor:** Employee
**Preconditions:** The employee is signed in.

**Main flow:**

1. The employee opens the booking page.
2. The employee chooses a room, a date, a start time and a duration.
3. The employee selects "Book".
4. The system saves the booking (if the room is under maintenance, continue with A2) and shows "Booked: <room>, <date> <start>–<end>".

**Alternative flows:**

- **A1** At step 4 the slot is taken. The employee picks one of the suggested rooms and books it.

**Error flows:**

- **E1** The slot overlaps an existing booking of the room. The system shows "This room is already booked from <start> to <end>" and makes no booking.
- **E2** The booking starts before 08:00 or ends after 20:00. The system shows "Bookings must be between 08:00 and 20:00" and makes no booking.
- **E3** The date is more than 14 days ahead. The system shows "You can book up to 14 days ahead" and makes no booking.

## UC-02 Cancel a booking

**Actor:** Organiser
**Preconditions:** The organiser is signed in and has a booking.

**Main flow:**

1. The organiser opens "My bookings".
2. The organiser selects "Cancel" on a booking and confirms.
3. The system frees the room and shows "Booking cancelled".

**Error flows:**

- **E1** The booking has already started. The system shows "This booking has started and cannot be cancelled".
