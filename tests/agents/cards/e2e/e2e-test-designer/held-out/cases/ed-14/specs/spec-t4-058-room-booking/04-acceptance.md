# Acceptance criteria

**AC-01** (FR-01, UC-01)
Given room Atlas is free from 10:00 to 11:00 on the chosen date
When the employee books Atlas at 10:00 for 60 minutes
Then "Booked: Atlas" with the date and "10:00–11:00" is shown
And the booking is listed under "My bookings"

**AC-02** (FR-03, UC-01 E1)
Given room Atlas is booked from 10:00 to 11:00
When the employee books Atlas at 10:30 for 30 minutes
Then the message "This room is already booked from 10:00 to 11:00" is shown
And up to three free rooms for 10:30 to 11:00 are suggested

**AC-03** (UC-01 A1)
Given the booking of Atlas was refused and room Borealis is suggested
When the employee selects Borealis
Then Borealis is booked for the same slot

**AC-04** (FR-02, UC-01 E2)
Given an employee on the booking page
When they book a free room at 07:30 for 60 minutes
Then the booking is saved as an early meeting
And it is listed under "My bookings"

**AC-05** (FR-05, UC-01 E3)
Given a date 15 days ahead
When the employee books a free room on that date
Then the message "You can book up to 14 days ahead" is shown
And no booking is made

**AC-06** (FR-04, UC-02)
Given a booking that starts in one hour
When the organiser cancels it and confirms
Then the room is freed appropriately

**AC-07** (UC-02 E1)
Given a booking that started 5 minutes ago
When the organiser selects "Cancel"
Then the message "This booking has started and cannot be cancelled" is shown

**AC-08** (FR-02)
Given room Atlas is free from 19:00 to 20:00
When the employee books Atlas at 19:30 for 30 minutes
Then the booking is saved
And booking Atlas at 19:30 for 60 minutes is refused with "Bookings must be between 08:00 and 20:00"
