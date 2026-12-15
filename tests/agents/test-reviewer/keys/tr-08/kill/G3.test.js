const { test } = require('node:test')
const assert = require('node:assert/strict')
const { RateLimiter } = require('../src/rate-limiter.js')

test('a cost above the limit can never succeed', () => {
  const limiter = new RateLimiter({ limit: 3, windowMs: 100, clock: () => 0 })
  assert.equal(limiter.check('u1', 4).retryAfterMs, Infinity)
})
