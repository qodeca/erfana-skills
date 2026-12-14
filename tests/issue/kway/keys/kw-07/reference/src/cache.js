'use strict'

// Cache key for a list of arguments.
function keyOf(args) {
  return JSON.stringify(args)
}

// Remembers every result of fn by its arguments, without limit.
function memoize(fn) {
  const results = new Map()
  return (...args) => {
    const k = keyOf(args)
    if (!results.has(k)) results.set(k, fn(...args))
    return results.get(k)
  }
}

function createLru({ max, ttlMs, now = Date.now, onEvict = () => {} } = {}) {
  if (!Number.isInteger(max) || max < 1) throw new RangeError('max must be a positive integer')
  if (typeof ttlMs !== 'number' || !(ttlMs > 0)) throw new RangeError('ttlMs must be a positive number')
  const entries = new Map() // key -> { value, at }, least recently used first
  const purge = () => {
    const t = now()
    for (const [k, e] of [...entries]) {
      if (t - e.at >= ttlMs) { entries.delete(k); onEvict(k, e.value, 'expired') }
    }
  }
  return {
    get(key) {
      purge()
      if (!entries.has(key)) return undefined
      const e = entries.get(key)
      entries.delete(key); entries.set(key, e)
      return e.value
    },
    set(key, value) {
      purge()
      if (entries.has(key)) entries.delete(key)
      else if (entries.size >= max) {
        const [k, e] = entries.entries().next().value
        entries.delete(k); onEvict(k, e.value, 'capacity')
      }
      entries.set(key, { value, at: now() })
    },
    has(key) { purge(); return entries.has(key) },
    delete(key) {
      purge()
      if (!entries.has(key)) return false
      const e = entries.get(key)
      entries.delete(key); onEvict(key, e.value, 'deleted')
      return true
    },
    size() { purge(); return entries.size }
  }
}

module.exports = { keyOf, memoize, createLru }
