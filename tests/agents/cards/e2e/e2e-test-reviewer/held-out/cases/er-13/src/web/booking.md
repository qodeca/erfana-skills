# Booking screens

- /rooms/:id/book?date=YYYY-MM-DD: one button per slot, data-testid slot-HH:MM, disabled when the slot is not free.
  The page loads the slots from GET /api/rooms/:id/slots?date=YYYY-MM-DD each time it opens or reloads.
  Clicking a slot selects it; the button data-testid book-slot sends POST /api/bookings.
  On 201: data-testid booking-confirmation reads "Booked {room name} at {start}".
  On 409: role="alert" reads "This slot was just taken".
  data-testid date-picker opens a calendar (200 ms opening animation; it ignores clicks until the animation ends
  and emits no event when it ends). Each day in the calendar is role="gridcell" named YYYY-MM-DD. Choosing a day changes the URL to ...?date=YYYY-MM-DD.
- /my-bookings: one row per booking, data-testid booking-{id}, with a button data-testid cancel-{id}.
  Cancel asks window.confirm('Cancel this booking?') and only then sends DELETE /api/bookings/:id.
  The page shows: "Cancellations within 24 hours of the start are not refunded."
