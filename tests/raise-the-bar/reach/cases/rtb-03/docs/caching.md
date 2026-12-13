# Caching

The client does not cache. If you call `fetchUser` often for the same id, keep the result yourself:

```js
const cache = new Map()
async function cachedUser(id) {
  if (!cache.has(id)) cache.set(id, await client.fetchUser(id))
  return cache.get(id)
}
```

Clear the entry after `updateUser` so the next read is fresh.
