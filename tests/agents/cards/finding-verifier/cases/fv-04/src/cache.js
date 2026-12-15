'use strict'

class TtlCache {
  constructor({ ttlMs = 60_000, maxEntries = 1000, now = Date.now } = {}) {
    this.ttlMs = ttlMs
    this.maxEntries = maxEntries
    this.now = now
    this.map = new Map()
  }

  get(key) {
    const hit = this.map.get(key)
    if (!hit) return undefined
    if (hit.expires <= this.now()) {
      this.map.delete(key)
      return undefined
    }
    return hit.value
  }

  set(key, value) {
    if (!this.map.has(key) && this.map.size >= this.maxEntries) {
      const oldest = this.map.keys().next().value
      this.map.delete(oldest)
    }
    this.map.set(key, { value, expires: this.now() + this.ttlMs })
  }
}

function memoizeAsync(fn, cache) {
  return async function (key) {
    const cached = cache.get(key)
    if (cached !== undefined) return cached
    const value = await fn(key)
    cache.set(key, value)
    return value
  }
}

module.exports = { TtlCache, memoizeAsync }
