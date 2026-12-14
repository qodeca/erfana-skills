'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { createRateLimiter } = require('../src/limiter')
const { handle } = require('../src/gateway')

function clock(start = 1000000) {
  let t = start
  const now = () => t
  now.advance = ms => { t += ms }
  return now
}

test('buckets start full and drain', () => {
  const now = clock()
  const l = createRateLimiter({ capacity: 3, refillPerSec: 1, now })
  assert.equal(l.remaining('a'), 3)
  assert.equal(l.tryRemove('a'), true)
  assert.equal(l.tryRemove('a'), true)
  assert.equal(l.tryRemove('a'), true)
  assert.equal(l.tryRemove('a'), false)
  assert.equal(l.remaining('a'), 0)
})

test('keys are independent', () => {
  const l = createRateLimiter({ capacity: 1, refillPerSec: 1, now: clock() })
  assert.equal(l.tryRemove('a'), true)
  assert.equal(l.tryRemove('b'), true)
  assert.equal(l.tryRemove('a'), false)
})

test('continuous refill, capped at capacity', () => {
  const now = clock()
  const l = createRateLimiter({ capacity: 10, refillPerSec: 4, now })
  assert.equal(l.tryRemove('k', 10), true)
  now.advance(250)
  assert.equal(l.remaining('k'), 1)
  now.advance(125)
  assert.equal(l.remaining('k'), 1)
  now.advance(125)
  assert.equal(l.remaining('k'), 2)
  now.advance(60000)
  assert.equal(l.remaining('k'), 10)
})

test('a refused request removes nothing', () => {
  const now = clock()
  const l = createRateLimiter({ capacity: 5, refillPerSec: 1, now })
  assert.equal(l.tryRemove('k', 4), true)
  assert.equal(l.tryRemove('k', 2), false)
  assert.equal(l.remaining('k'), 1)
  now.advance(1000)
  assert.equal(l.tryRemove('k', 2), true)
})

test('fractional tokens accumulate', () => {
  const now = clock()
  const l = createRateLimiter({ capacity: 2, refillPerSec: 0.5, now })
  l.tryRemove('k', 2)
  now.advance(1000)
  assert.equal(l.tryRemove('k'), false)
  now.advance(1000)
  assert.equal(l.tryRemove('k'), true)
})

test('validation', () => {
  assert.throws(() => createRateLimiter({ capacity: 0, refillPerSec: 1 }), RangeError)
  assert.throws(() => createRateLimiter({ capacity: 5, refillPerSec: -1 }), RangeError)
  const l = createRateLimiter({ capacity: 5, refillPerSec: 1 })
  assert.throws(() => l.tryRemove('k', 6), RangeError)
  assert.throws(() => l.tryRemove('k', 0), RangeError)
})

test('defaults to Date.now', () => {
  const l = createRateLimiter({ capacity: 2, refillPerSec: 1 })
  assert.equal(l.tryRemove('x'), true)
  assert.equal(l.remaining('x'), 1)
})

test('gateway returns 429 after 100 quick requests', () => {
  for (let i = 0; i < 100; i++) assert.equal(handle({ clientId: 'flood' }).status, 200)
  assert.equal(handle({ clientId: 'flood' }).status, 429)
  assert.equal(handle({ clientId: 'calm' }).status, 200)
})
