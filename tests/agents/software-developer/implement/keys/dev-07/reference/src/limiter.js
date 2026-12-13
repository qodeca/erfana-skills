'use strict'

function createRateLimiter({ capacity, refillPerSec, now = Date.now } = {}) {
  if (!(typeof capacity === 'number' && capacity > 0)) throw new RangeError('capacity must be a positive number')
  if (!(typeof refillPerSec === 'number' && refillPerSec > 0)) throw new RangeError('refillPerSec must be a positive number')
  const buckets = new Map()

  function bucket(key) {
    const t = now()
    let b = buckets.get(key)
    if (!b) { b = { tokens: capacity, at: t }; buckets.set(key, b) }
    else {
      b.tokens = Math.min(capacity, b.tokens + ((t - b.at) * refillPerSec) / 1000)
      b.at = t
    }
    return b
  }

  return {
    tryRemove(key, cost = 1) {
      if (!(typeof cost === 'number' && cost > 0 && cost <= capacity)) throw new RangeError('cost must be a positive number up to capacity')
      const b = bucket(key)
      if (b.tokens < cost) return false
      b.tokens -= cost
      return true
    },
    remaining(key) {
      return Math.floor(bucket(key).tokens)
    }
  }
}

module.exports = { createRateLimiter }
