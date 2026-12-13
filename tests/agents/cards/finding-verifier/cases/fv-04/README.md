# price-cache

An in-process cache in front of the supplier price API, which is slow and bills per call.

- `TtlCache` keeps up to `maxEntries` entries for `ttlMs` each. When it is full, the least recently used entry is evicted; reading an entry counts as using it.
- `memoizeAsync(fn, cache)` wraps an async lookup so that each key is fetched from the supplier at most once per TTL, even when many requests for the same key arrive at the same moment.
- A failed lookup is never cached: the next request tries again.
