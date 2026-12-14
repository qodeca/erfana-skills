# Readable durations

`src/report.js` prints raw seconds (`step test took 3605s`), which people find hard
to read. Add `formatDuration(seconds)` to `src/format.js` and use it in
`stepLine` in `src/report.js`.

- Input is a whole number of seconds, 0 or more.
- Output uses `h`, `m` and `s` parts separated by one space, largest first,
  and leaves out parts that are zero, for example `2h 5s`.
- Zero seconds prints `0s`.
- Negative or non-integer input throws a `RangeError`.
