# Convert mills to cents

`src/export.js` truncates mills to cents (`Math.floor(mills / 10)`), so employees
lose up to 0.9 of a cent per line. Add `toCents(mills)` to `src/round.js` that
rounds to the nearest cent, and use it in `exportLine`.

- Input is an integer number of mills, possibly negative (corrections).
- Output is an integer number of cents.
- Exact halves (a last digit of 5) follow the agreed rounding rule.
