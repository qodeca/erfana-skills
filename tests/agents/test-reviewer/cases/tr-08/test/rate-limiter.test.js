const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { RateLimiter } = require('../src/rate-limiter.js')

function setup(limit = 3, windowMs = 1000) {
  const clock = { now: 0 }
  const limiter = new RateLimiter({ limit, windowMs, clock: () => clock.now })
  return { clock, limiter }
}

describe('RateLimiter', () => {
  it('allows up to the limit and counts down', () => {
    const { limiter } = setup()
    assert.deepEqual(limiter.check('u1'), { allowed: true, remaining: 2, retryAfterMs: 0 })
    assert.deepEqual(limiter.check('u1'), { allowed: true, remaining: 1, retryAfterMs: 0 })
    assert.deepEqual(limiter.check('u1'), { allowed: true, remaining: 0, retryAfterMs: 0 })
  })

  it('denies past the limit and says when to retry', () => {
    const { clock, limiter } = setup()
    limiter.check('u1')
    clock.now = 200
    limiter.check('u1')
    limiter.check('u1')
    clock.now = 500
    assert.deepEqual(limiter.check('u1'), { allowed: false, remaining: 0, retryAfterMs: 500 })
  })

  it('keeps keys apart', () => {
    const { limiter } = setup(1)
    assert.equal(limiter.check('a').allowed, true)
    assert.equal(limiter.check('b').allowed, true)
    assert.equal(limiter.check('a').allowed, false)
  })

  it('frees capacity as old hits leave the window', () => {
    const { clock, limiter } = setup()
    limiter.check('u1')
    clock.now = 600
    limiter.check('u1')
    limiter.check('u1')
    clock.now = 1200
    assert.deepEqual(limiter.check('u1'), { allowed: true, remaining: 0, retryAfterMs: 0 })
    assert.equal(limiter.check('u1').allowed, false)
  })

  it('a check with a cost uses several units', () => {
    const { limiter } = setup(5)
    assert.equal(limiter.check('u1', 3).remaining, 2)
    assert.equal(limiter.check('u1', 2).remaining, 0)
  })

  it('a denied check uses nothing', () => {
    const { limiter } = setup(2)
    limiter.check('u1')
    assert.equal(limiter.check('u1', 2).allowed, false)
    assert.deepEqual(limiter.check('u1'), { allowed: true, remaining: 0, retryAfterMs: 0 })
  })

  it('reset clears one key only', () => {
    const { limiter } = setup(1)
    limiter.check('a')
    limiter.check('b')
    limiter.reset('a')
    assert.equal(limiter.check('a').allowed, true)
    assert.equal(limiter.check('b').allowed, false)
  })

  it('forgets keys whose hits have all expired', () => {
    const { clock, limiter } = setup()
    limiter.check('a')
    clock.now = 500
    limiter.check('b')
    assert.equal(limiter.trackedKeys(), 2)
    clock.now = 1100
    assert.equal(limiter.trackedKeys(), 1)
    clock.now = 5000
    assert.equal(limiter.trackedKeys(), 0)
  })

  it('rejects a bad configuration', () => {
    assert.throws(() => new RateLimiter({ limit: 0, windowMs: 1000 }), /limit/)
    assert.throws(() => new RateLimiter({ limit: 2.5, windowMs: 1000 }), /limit/)
    assert.throws(() => new RateLimiter({ limit: 3, windowMs: 0 }), /windowMs/)
    assert.throws(() => new RateLimiter({ limit: 3 }), /windowMs/)
  })
})
