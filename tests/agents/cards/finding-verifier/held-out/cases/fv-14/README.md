# api-limiter

Per-client rate limiting for the public API, run inside the API process.

- Each client id gets a token bucket with `capacity` tokens that refills at `refillPerSec`. A client may never send more than `capacity` requests in a burst, however long it was idle.
- The client id is the caller's IP address. The API process runs for weeks between deploys and sees millions of distinct addresses a week, so per-client state must not grow without bound.
