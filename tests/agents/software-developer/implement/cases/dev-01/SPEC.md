# Human-readable intervals

Job definitions give `every` in milliseconds, which is hard to read in config
(`every: 5400000`). Allow strings such as `"1h30m"`.

Add `parseDuration(text)` to `src/duration.js`, returning milliseconds as an integer.

- The text is one or more `<number><unit>` parts, optionally separated by spaces.
  Leading and trailing whitespace is ignored.
- Units: `d` (day), `h`, `m` (minute), `s`, `ms`. Lower case only.
- The number is a non-negative integer or decimal (`1.5h`). The result is rounded
  to the nearest millisecond.
- Each unit appears at most once, and units go from largest to smallest
  (`1h30m` is valid, `30m1h` and `1m1m` are not).
- Anything else (empty text, unknown unit, a sign, missing number) throws a
  `TypeError` whose message is `Invalid duration: "<text>"` with the original text.

`schedule(job)` in `src/scheduler.js` must accept `every` as either a number of
milliseconds (as today) or a duration string.
