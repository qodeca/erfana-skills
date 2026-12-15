'use strict'

class TokenBucket {
  constructor({ capacity, refillPerSec, now = () => Date.now() }) {
    if (!(capacity > 0) || !(refillPerSec > 0)) {
      throw new RangeError('capacity and refillPerSec must be positive')
    }
    this.capacity = capacity
    this.refillPerSec = refillPerSec
    this.now = now
    this.tokens = capacity
    this.last = now()
  }

  refill() {
    const t = this.now()
    const elapsed = (t - this.last) / 1000
    this.tokens = this.tokens + elapsed * this.refillPerSec
    this.last = t
  }

  take(n = 1) {
    this.refill()
    if (this.tokens >= n) {
      this.tokens -= n
      return true
    }
    return false
  }
}

const buckets = new Map()

function allow(clientId, opts) {
  let bucket = buckets.get(clientId)
  if (!bucket) {
    bucket = new TokenBucket(opts)
    buckets.set(clientId, bucket)
  }
  return bucket.take()
}

module.exports = { TokenBucket, allow }
