# Class booking – use cases

## UC-01 Book a class

Actor: member.

- **Main flow:** open the class, press Book; the class shows "Booked" and one fewer free seat.
- **A1 – class full:** Book is replaced by Join waitlist; after joining, the class shows "Waitlisted, position N".
- **E1 – booking limit:** the member already holds 3 future bookings. "You can hold up to 3 bookings" shows and nothing is booked.

## UC-02 Cancel a booking

Actor: member.

- **Main flow:** 12 hours or more before the start, press Cancel; the booking is cancelled at no cost.
- **A1 – late cancellation:** less than 12 hours before the start, a dialog names the one-credit fee; confirming cancels and takes one credit.
- **E1 – class started:** after the start time Cancel is not shown.
