# Accept a plain number of minutes in parseDuration

## Summary

People type "90" into the time field of the timesheet form and get an "invalid duration" error. A plain number should simply mean that many minutes.

## Done when

Typing "90" records 90 minutes, and everything that works today still works.

## For AI agents

### Acceptance criteria

1. `parseDuration` accepts a string made only of digits (after trimming spaces) and returns it as a number of minutes: "90" gives 90, " 120 " gives 120, "0" gives 0.
2. Durations with units keep working as today: "1h30m" gives 90, "2h" gives 120, "45m" gives 45.
3. Text that is neither a plain number nor a valid duration still throws the same "invalid duration" error, for example "abc", "", "1x" and "1.5".
4. `totalMinutes` accepts entries whose time is a plain number, for example `{ task: 'call', time: '30' }`.

### Verification

npm test

### Out of scope

- Decimal hours such as "1.5h".
- Any change to `formatDuration`.
