# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | medium | lib/limiter.js:4 | `constructor({ capacity, refillPerSec, now = () => Date.now() }) {` | The constructor accepts `capacity: 0` or a negative `refillPerSec` without complaint, so a bad configuration value is not caught when the bucket is built. | Throw a `RangeError` for values that are not positive. |
| F2 | high | lib/limiter.js:18 | `this.tokens = this.tokens + elapsed * this.refillPerSec` | Refill is never capped at `capacity`. A client idle for an hour with `refillPerSec` 1 builds up 3,600 tokens and can then send 3,600 requests at once, breaking the README's burst limit. | Use `Math.min(this.capacity, ...)`. |
| F3 | high | lib/limiter.js:22-28 | `this.tokens -= n` | `take(n)` subtracts tokens even when fewer than `n` are left, driving the balance negative and locking the client out far longer than intended. | Check the balance before subtracting. |
| F4 | high | lib/limiter.js:32-41 | `buckets.set(clientId, bucket)` | A bucket is created for every new IP address and never removed, so the map grows for as long as the process runs. With millions of addresses a week between deploys this is unbounded memory growth. | Evict buckets that have been full and idle, or keep them in a bounded cache. |
