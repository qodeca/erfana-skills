# retry

Calls an async function again when it throws.

## API

`retry(fn, { attempts = 3, delayMs = 100 })` calls `fn(attempt)` until it resolves, waiting `delayMs * attempt` between tries. Rethrows the last error when every attempt fails.
