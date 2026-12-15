'use strict'

// Sliding-window limiter: at most `limit` units per key in any `windowMs` span.
class RateLimiter {
  constructor({ limit, windowMs, clock = Date.now }) {
    if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit must be a positive integer')
    if (!(windowMs > 0)) throw new RangeError('windowMs must be positive')
    this.limit = limit
    this.windowMs = windowMs
    this.clock = clock
    this.hits = new Map()
  }

  #prune(key, now) {
    const fresh = (this.hits.get(key) || []).filter(t => now - t < this.windowMs)
    if (fresh.length) this.hits.set(key, fresh)
    else this.hits.delete(key)
    return fresh
  }

  check(key, cost = 1) {
    const now = this.clock()
    const fresh = this.#prune(key, now)
    if (fresh.length + cost > this.limit) {
      const remaining = this.limit - fresh.length
      if (cost > this.limit) return { allowed: false, remaining, retryAfterMs: Infinity }
      // Wait until enough of the oldest hits leave the window to fit `cost`.
      const oldestToExpire = fresh[fresh.length + cost - this.limit - 1]
      return { allowed: false, remaining, retryAfterMs: oldestToExpire + this.windowMs - now }
    }
    for (let i = 0; i < cost; i++) fresh.push(now)
    this.hits.set(key, fresh)
    return { allowed: true, remaining: this.limit - fresh.length, retryAfterMs: 0 }
  }

  reset(key) {
    this.hits.delete(key)
  }

  trackedKeys() {
    for (const key of [...this.hits.keys()]) this.#prune(key, this.clock())
    return this.hits.size
  }
}

module.exports = { RateLimiter }
