# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | src/cache.js:11-19 and 22-24 | `const oldest = this.map.keys().next().value` | Eviction removes the entry that was inserted first, and `get` never moves an entry it reads. A key read on every request is still evicted when it is the oldest insert, so the cache is first-in-first-out, not least recently used as the README states. | In `get`, delete and re-insert the entry on a hit so that `Map` order tracks use. |
| F2 | high | src/cache.js:13 | `if (!hit) return undefined` | Cached falsy values are lost: a price of `0` or an empty string is stored, but `get` treats it as a miss and returns `undefined`, so free items are fetched from the supplier on every request. | Use `this.map.has(key)` instead of a truthiness check. |
| F3 | high | src/cache.js:30-37 | `const value = await fn(key)` | Concurrent requests for the same key all miss the cache and each call the supplier, because the value is stored only after `fn` resolves. Ten simultaneous requests for one product cost ten billed calls, against the README's at-most-once rule. | Cache the pending promise per key and share it between callers. |
| F4 | critical | src/cache.js:34-35 | `cache.set(key, value)` | A rejected lookup is cached: when the supplier call fails, the failure is stored and every later request for that key gets the same error until the TTL runs out. | Store the value only after a successful call. |
