# Bounded cache

The price service caches every SKU it ever saw in a `Map`, and the process runs out
of memory after a few days. Replace it with a least-recently-used cache.

Add a class `LruCache` to `src/lru.js` (`module.exports = { LruCache }`):

- `new LruCache(capacity)` - `capacity` is an integer of at least 1, otherwise
  throw a `RangeError`.
- `get(key)` - the value, or `undefined` when absent. A hit makes the key the most
  recently used.
- `set(key, value)` - stores the value and makes the key the most recently used;
  returns the cache. When a new key would exceed the capacity, the least recently
  used key is evicted first. Setting an existing key replaces its value.
- `has(key)` - boolean; does **not** change the order.
- `delete(key)` - removes the key; returns whether it was present.
- `size` - read-only property with the number of keys.
- `keys()` - an array of keys from most to least recently used.

Then use it in `src/prices.js` with a capacity of 1000.
