# Read and write job timeouts as short durations

## Summary

Job timeouts are typed in the scheduler settings as raw milliseconds, and people get them wrong by a factor of a thousand. Settings should accept and show short durations such as `1h30m` instead, so the time helpers need to parse and format them exactly.

## Done when

The time helpers turn a short duration into milliseconds and milliseconds back into a short duration.

## For AI agents

### Acceptance criteria

1. Add `parseDuration(text)` and `formatDuration(ms)` to `src/time.js` and export them.
2. A duration is one or more components; each component is a number followed directly by a unit: `d` (24 hours), `h`, `m` (minutes), `s`, or `ms` (milliseconds). A number is digits, optionally followed by `.` and more digits: `1.5h` is valid, `.5h` and `1.h` are not.
3. Components may be separated by spaces, and leading and trailing spaces are allowed.
4. Units must appear from largest to smallest (`d`, `h`, `m`, `s`, `ms`) and each at most once: `30m1h` and `1h1h` are invalid.
5. `parseDuration` returns the total in milliseconds, rounded to the nearest whole millisecond with halves rounded up: `0.0005s` is 1.
6. Anything else – empty or blank text, an unknown unit, a number without a unit, a sign, or a value that is not a string – makes `parseDuration` throw a `SyntaxError`.
7. `formatDuration(ms)` takes a non-negative integer (otherwise it throws a `RangeError`) and returns its components from `d` down to `ms`, leaving out zero components and with no spaces; 0 gives `0ms`. `parseDuration(formatDuration(x))` equals `x`.
8. Examples: `parseDuration('1h30m')` is 5400000; `parseDuration('2d 4h')` is 187200000; `formatDuration(93784005)` is `'1d2h3m4s5ms'`.

### Verification

npm test

### Out of scope

- Weeks, months, and years.
- The settings form.
