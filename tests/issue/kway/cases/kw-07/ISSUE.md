# Add a size-limited cache with expiry

## Summary

The price lookup service keeps every price it has ever fetched, so memory grows all day and prices go stale. It needs a cache that holds a limited number of entries, drops the least recently used one when full, and forgets entries after a set time, and that reports every removal so the service can count them.

## Done when

The caching helpers offer a cache with a size limit, expiry, and a callback for every entry it removes.

## For AI agents

### Acceptance criteria

1. Add `createLru({ max, ttlMs, now, onEvict })` to `src/cache.js` and export it. It returns an object with `get(key)`, `set(key, value)`, `has(key)`, `delete(key)`, and `size()`. `now` is a function returning the current time in milliseconds and defaults to `Date.now`; `onEvict` is optional.
2. `max` must be a positive integer and `ttlMs` a positive number; otherwise `createLru` throws a `RangeError`.
3. An entry expires `ttlMs` milliseconds after it was last `set`: it is expired as soon as `now() - setTime >= ttlMs`. Reading an entry does not extend its life.
4. Every call to `get`, `set`, `has`, `delete`, or `size` first removes all expired entries, calling `onEvict(key, value, 'expired')` for each, from least to most recently used.
5. `get` returns the value or `undefined`; a successful `get` makes the entry the most recently used. `has` returns whether the key is present and does not change the order. `size()` returns the number of entries.
6. `set` on a key that is present replaces its value, restarts its expiry, and makes it the most recently used, without calling `onEvict`. `set` on a new key when `max` entries are present first removes the least recently used entry and calls `onEvict(key, value, 'capacity')`.
7. `delete(key)` removes a present entry, calls `onEvict(key, value, 'deleted')`, and returns `true`; for a key that is not present it returns `false` and calls nothing.
8. Example: with `max: 2`, after `set('a')`, `set('b')`, `get('a')`, `set('c')`, the entry `b` is removed with reason `'capacity'` and `a` and `c` remain.

### Verification

npm test

### Out of scope

- Changing `memoize`.
- Expiry timers; entries are only removed when the cache is used.
