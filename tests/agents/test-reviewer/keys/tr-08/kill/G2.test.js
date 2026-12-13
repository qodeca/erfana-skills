const { test } = require('node:test')
const assert = require('node:assert/strict')
const { RateLimiter } = require('../src/rate-limiter.js')

test('retryAfterMs waits for enough hits to fit a larger cost', () => {
  let now = 0
  const limiter = new RateLimiter({ limit: 3, windowMs: 100, clock: () => now })
  limiter.check('u1'); now = 10; limiter.check('u1'); now = 20; limiter.check('u1')
  now = 25
  assert.equal(limiter.check('u1', 2).retryAfterMs, 85)
})
