# Add business days to a date for ticket deadlines

## Summary

Support promises an answer within a number of business days, but the deadline shown on a ticket counts weekends and public holidays, so agents see deadlines that are too early. The date helpers need to add business days to a date, skipping weekends and the holidays support observes.

## Done when

The date helpers can move a date forward or back by a number of business days, given a list of holidays.

## For AI agents

### Acceptance criteria

1. Add `addBusinessDays(dateStr, n, holidays)` to `src/dates.js` and export it. It returns a `YYYY-MM-DD` string. `holidays` is an array of `YYYY-MM-DD` strings and defaults to `[]`. All dates are handled in UTC.
2. A business day is a Monday to Friday that is not in `holidays`. A holiday that falls on a Saturday or Sunday has no extra effect, and a holiday listed twice counts once.
3. For `n > 0`, step forward one calendar day at a time from `dateStr` and count each business day reached; return the day on which the count reaches `n`. The start date itself is never counted, whether or not it is a business day.
4. For `n < 0`, do the same backwards, counting `-n` business days.
5. For `n = 0`, return `dateStr` when it is a business day, otherwise the next business day after it.
6. Results are correct across month ends, year ends, and 29 February.
7. An invalid `dateStr` or holiday (wrong format, or not a real calendar date such as `2026-02-30`) makes it throw a `RangeError`. An `n` that is not an integer makes it throw a `TypeError`.
8. Examples: `addBusinessDays('2026-03-06', 1)` (a Friday) is `'2026-03-09'`; `addBusinessDays('2026-03-07', 1)` (a Saturday) is `'2026-03-09'`; `addBusinessDays('2026-03-09', -1)` is `'2026-03-06'`.

### Verification

npm test

### Out of scope

- Business hours within a day.
- Where the holiday list comes from.
