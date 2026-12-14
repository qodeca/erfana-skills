# Merge busy periods and find free slots in a day

## Summary

The booking page offers times that are already taken when two bookings overlap or sit back to back, because it walks the raw booking list. The scheduling helpers need to merge busy periods and list the free slots of a day, so the page only offers times that are really free.

## Done when

Given a room's bookings for a day, the helpers return the merged busy periods and the free slots that are long enough for a meeting.

## For AI agents

### Acceptance criteria

1. Add `mergeBusy(intervals)` and `freeSlots(busy, dayStart, dayEnd, minLength)` to `src/calendar.js` and export them. An interval is a two-element array `[start, end]` of whole minutes and covers the half-open range from `start` up to, but not including, `end`.
2. `mergeBusy` accepts intervals in any order and returns them sorted by start.
3. Intervals that overlap are merged into one, and so are intervals that touch (one ends exactly where the next starts): `[[0, 30], [30, 45]]` becomes `[[0, 45]]`.
4. Zero-length intervals (`start` equal to `end`) are dropped. An interval whose `end` is before its `start` makes `mergeBusy` throw a `RangeError`.
5. Neither function changes the arrays it is given; both return new arrays.
6. `freeSlots` returns, sorted by start, the gaps inside `[dayStart, dayEnd)` that no busy interval covers. Busy intervals may be unsorted, overlapping, or partly or wholly outside the day; parts outside the day are ignored.
7. Only gaps at least `minLength` minutes long are returned; `minLength` defaults to 0, and a zero-length gap is never returned.
8. `freeSlots` throws a `RangeError` when `dayEnd` is before `dayStart`, and returns `[]` when they are equal.
9. Examples: `mergeBusy([[60, 120], [0, 30], [30, 45], [100, 150], [200, 200]])` is `[[0, 45], [60, 150]]`; `freeSlots([[60, 120]], 0, 240, 30)` is `[[0, 60], [120, 240]]`.

### Verification

npm test

### Out of scope

- Time zones and dates; all values are minutes within one day.
- Showing the slots on the booking page.
