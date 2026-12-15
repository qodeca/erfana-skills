# Free slots

The front desk wants to see when a room is free. Add to `src/slots.js`:

- `mergeBookings(bookings)` - `bookings` is an array of `{ start, end }` (integers,
  `start < end`). Returns a new array where overlapping **or touching** bookings
  (one ends exactly when the next starts) are merged, sorted by `start`. The input
  array and its objects are not changed. A booking with `start >= end` throws a
  `RangeError`.
- `freeSlots(bookings, dayStart, dayEnd)` - the gaps between `dayStart` and
  `dayEnd` not covered by any booking, as `{ start, end }` sorted by start. Bookings
  that reach outside the day are clipped to it. No zero-length gaps.
