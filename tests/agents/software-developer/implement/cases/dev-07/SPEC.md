# Per-client rate limiting

One client can flood the API. Add a token-bucket limiter.

`createRateLimiter({ capacity, refillPerSec, now })` in `src/limiter.js` returns an
object with:

- `tryRemove(key, cost = 1)` - each `key` has its own bucket that starts full with
  `capacity` tokens. Tokens refill continuously at `refillPerSec` per second, never
  above `capacity`. If the bucket holds at least `cost` tokens, remove them and
  return `true`; otherwise remove nothing and return `false`.
- `remaining(key)` - the whole tokens currently available (`Math.floor`), after refill.

`now` is a function returning the current time in milliseconds; it defaults to
`Date.now`. `capacity` and `refillPerSec` must be positive numbers, and `cost` a
positive number no larger than `capacity`; otherwise throw a `RangeError`.

Then make `handle(request)` in `src/gateway.js` answer `{ status: 429 }` when the
client (`request.clientId`) is over its limit. Use capacity 100 and 10 per second.
