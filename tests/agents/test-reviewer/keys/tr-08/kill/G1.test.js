const { test } = require('node:test')
const assert = require('node:assert/strict')
const { RateLimiter } = require('../src/rate-limiter.js')

test('a hit leaves the window exactly windowMs later', () => {
  let now = 0
  const limiter = new RateLimiter({ limit: 1, windowMs: 1000, clock: () => now })
  limiter.check('u1')
  now = 1000
  assert.equal(limiter.check('u1').allowed, true)
})
