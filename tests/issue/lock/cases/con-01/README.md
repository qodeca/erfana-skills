# timesheet-tools

Small helpers for the timesheet importer.

- `parseDuration(text)` turns "1h30m", "2h" or "45m" into minutes.
- `formatDuration(minutes)` does the reverse.
- `totalMinutes(entries)` and `summary(entries)` work on `{ task, time }` entries.

Run the tests with `npm test`.
