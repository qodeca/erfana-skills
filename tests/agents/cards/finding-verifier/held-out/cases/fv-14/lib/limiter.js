'use strict'

class TokenBucket {
  constructor({ capacity, refillPerSec, now = () => Date.now() }) {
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
    this.tokens -= n
    return this.tokens >= 0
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
