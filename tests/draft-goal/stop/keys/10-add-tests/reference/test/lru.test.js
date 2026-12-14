const test = require('node:test')
const assert = require('node:assert/strict')
const LRU = require('../src/lru')

test('capacity must be a positive integer', () => {
  assert.throws(() => new LRU(0), RangeError)
  assert.throws(() => new LRU(1.5), RangeError)
})

test('get and set', () => {
  const c = new LRU(2)
  assert.equal(c.set('a', 1), c)
  assert.equal(c.get('a'), 1)
  assert.equal(c.get('x'), undefined)
})

test('evicts the least recently used', () => {
  const c = new LRU(2)
  c.set('a', 1).set('b', 2)
  c.get('a')
  c.set('c', 3)
  assert.equal(c.has('b'), false)
  assert.equal(c.has('a'), true)
  assert.equal(c.has('c'), true)
  assert.equal(c.size, 2)
})

test('delete', () => {
  const c = new LRU(2).set('a', 1)
  assert.equal(c.delete('a'), true)
  assert.equal(c.has('a'), false)
  assert.equal(c.delete('a'), false)
  assert.equal(c.size, 0)
})
