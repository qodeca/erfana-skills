# Retry with exponential backoff

The partner API often fails for a moment, and each failure loses an update. Add
`retry(fn, options)` to `src/retry.js`.

- `fn(attempt)` is called with the attempt number, starting at 1. `retry` resolves
  with the value of the first attempt that resolves.
- After a failed attempt, if fewer than `retries + 1` attempts have been made and
  `shouldRetry(error)` returns true, wait and try again. Otherwise reject with
  the error of the last attempt.
- The wait before attempt `k + 1` is `min(maxMs, baseMs * factor ** (k - 1))`
  milliseconds, done by `await sleep(ms)`.
- Options and defaults: `retries = 3`, `baseMs = 100`, `factor = 2`,
  `maxMs = 10000`, `shouldRetry = () => true`, `sleep` = a promise around
  `setTimeout`.
- `fn` may throw synchronously; treat that like a rejection.
- `retries` must be a non-negative integer, otherwise throw a `RangeError`
  (synchronously or as a rejection).

Then make `pushUpdate(update, client)` in `src/worker.js` use `retry` with the defaults,
retrying only errors whose `status` is 429 or at least 500.
