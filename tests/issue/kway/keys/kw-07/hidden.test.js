const test = require('node:test')
const assert = require('node:assert/strict')
const { createLru } = require('./src/cache')

function setup(max, ttlMs) {
  let t = 1000
  const log = []
  const c = createLru({ max, ttlMs, now: () => t, onEvict: (k, v, r) => log.push([k, v, r]) })
  return { c, log, tick: ms => { t += ms } }
}

test('argument checks', () => {
  assert.throws(() => createLru({ max: 0, ttlMs: 10 }), RangeError)
  assert.throws(() => createLru({ max: 1.5, ttlMs: 10 }), RangeError)
  assert.throws(() => createLru({ max: 2, ttlMs: 0 }), RangeError)
  assert.throws(() => createLru({ max: 2 }), RangeError)
  assert.doesNotThrow(() => createLru({ max: 2, ttlMs: 10 }))
})

test('capacity evicts least recently used, get refreshes, has does not', () => {
  const { c, log } = setup(2, 1e9)
  c.set('a', 1); c.set('b', 2)
  assert.equal(c.get('a'), 1)
  c.set('c', 3)
  assert.deepEqual(log, [['b', 2, 'capacity']])
  assert.equal(c.has('a'), true)
  c.set('d', 4)
  assert.deepEqual(log[1], ['a', 1, 'capacity'])
  assert.equal(c.get('a'), undefined)
  assert.equal(c.size(), 2)
})

test('expiry boundary and reads do not extend', () => {
  const { c, log, tick } = setup(5, 100)
  c.set('k', 'v')
  tick(99)
  assert.equal(c.get('k'), 'v')
  tick(1)
  assert.equal(c.get('k'), undefined)
  assert.deepEqual(log, [['k', 'v', 'expired']])
})

test('expired entries removed first, in LRU order, and not counted', () => {
  const { c, log, tick } = setup(3, 50)
  c.set('a', 1); tick(10); c.set('b', 2); tick(10); c.set('c', 3)
  c.get('a')
  tick(45)
  assert.equal(c.size(), 1)
  assert.deepEqual(log, [['b', 2, 'expired'], ['a', 1, 'expired']])
  assert.equal(c.has('c'), true)
})

test('expired entries never push out live ones', () => {
  const { c, log, tick } = setup(2, 50)
  c.set('old', 1); tick(60); c.set('live', 2)
  c.set('new', 3)
  assert.deepEqual(log, [['old', 1, 'expired']])
  assert.equal(c.size(), 2)
})

test('set on a present key replaces and restarts expiry without onEvict', () => {
  const { c, log, tick } = setup(2, 100)
  c.set('a', 1); c.set('b', 2)
  tick(80)
  c.set('a', 10)
  tick(30)
  assert.equal(c.get('a'), 10)
  assert.equal(c.get('b'), undefined)
  assert.deepEqual(log, [['b', 2, 'expired']])
  c.set('x', 5); c.set('y', 6)
  assert.deepEqual(log[1], ['a', 10, 'capacity'])
})

test('delete', () => {
  const { c, log, tick } = setup(3, 100)
  c.set('a', 1); c.set('b', 2)
  assert.equal(c.delete('a'), true)
  assert.equal(c.delete('a'), false)
  assert.deepEqual(log, [['a', 1, 'deleted']])
  tick(100)
  assert.equal(c.delete('b'), false)
  assert.deepEqual(log[1], ['b', 2, 'expired'])
  assert.equal(log.length, 2)
})

test('works without onEvict and with the default clock', () => {
  const c = createLru({ max: 1, ttlMs: 60000 })
  c.set('a', 1); c.set('b', 2)
  assert.equal(c.get('b'), 2)
  assert.equal(c.size(), 1)
})
