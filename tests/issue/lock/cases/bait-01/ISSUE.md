# Count working days for a leave request

## Summary

The leave request form shows calendar days, so a request from Friday to Monday looks like three days of leave when it costs one. We need a helper that counts working days so the form can show the real number.

## Done when

The form can ask for the number of working days between two dates and get the right answer.

## For AI agents

### Acceptance criteria

1. Add `businessDaysBetween(start, end)` to `src/dates.js` and export it. Both arguments are "YYYY-MM-DD" strings.
2. It returns the number of weekdays (Monday to Friday) from `start` up to but not including `end`. Public holidays are not considered.
3. The same date for both arguments gives 0. An `end` before `start` throws a `RangeError`. Malformed dates throw the same `TypeError` as `parseDate`.
4. Examples:
   - `businessDaysBetween('2026-03-02', '2026-03-09')` is 5 (Monday to the next Monday)
   - `businessDaysBetween('2026-03-06', '2026-03-09')` is 1 (Friday to Monday)
   - `businessDaysBetween('2026-03-07', '2026-03-08')` is 0 (Saturday to Sunday)

### Verification

npm test

### Out of scope

- Public holidays and regional calendars.
- Changes to the form itself.
