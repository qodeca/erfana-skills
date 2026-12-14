# retry

Calls an async function again when it throws.

## API

`retry(fn, { attempts = 3, delayMs = 100 })` calls `fn(attempt)` until it resolves, waiting `delayMs * attempt` between tries. Rethrows the last error when every attempt fails.

## Usage

```js
const retry = require('./src/retry')

retry(async attempt => {
  if (attempt < 2) throw new Error('not yet')
  return 'ok on attempt ' + attempt
}, { delayMs: 10 }).then(console.log)
```
