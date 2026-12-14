'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { LruCache } = require('../src/lru')
const { priceOf, lookupCount } = require('../src/prices')

test('evicts the least recently used key', () => {
  const c = new LruCache(2)
  c.set('a', 1).set('b', 2)
  c.get('a')
  c.set('c', 3)
  assert.equal(c.has('b'), false)
  assert.equal(c.get('a'), 1)
  assert.equal(c.get('c'), 3)
  assert.equal(c.size, 2)
})

test('has does not refresh a key', () => {
  const c = new LruCache(2)
  c.set('a', 1); c.set('b', 2)
  assert.equal(c.has('a'), true)
  c.set('c', 3)
  assert.equal(c.has('a'), false)
})

test('setting an existing key updates value and recency without eviction', () => {
  const c = new LruCache(2)
  c.set('a', 1); c.set('b', 2); c.set('a', 10)
  assert.equal(c.size, 2)
  assert.deepEqual(c.keys(), ['a', 'b'])
  c.set('c', 3)
  assert.deepEqual(c.keys(), ['c', 'a'])
  assert.equal(c.get('a'), 10)
})

test('get of a missing key returns undefined; stored undefined counts as present', () => {
  const c = new LruCache(3)
  assert.equal(c.get('x'), undefined)
  c.set('u', undefined)
  assert.equal(c.has('u'), true)
  assert.equal(c.size, 1)
})

test('delete and size', () => {
  const c = new LruCache(3)
  c.set(1, 'one'); c.set(2, 'two')
  assert.equal(c.delete(1), true)
  assert.equal(c.delete(1), false)
  assert.equal(c.size, 1)
  assert.deepEqual(c.keys(), [2])
})

test('size is read-only', () => {
  const c = new LruCache(1)
  c.set('a', 1)
  try { c.size = 5 } catch {}
  assert.equal(c.size, 1)
})

test('capacity must be an integer of at least 1', () => {
  for (const bad of [0, -1, 1.5, '2', undefined]) assert.throws(() => new LruCache(bad), RangeError)
})

test('capacity one keeps only the last key', () => {
  const c = new LruCache(1)
  c.set('a', 1); c.set('b', 2)
  assert.deepEqual(c.keys(), ['b'])
})

test('the price service is bounded at 1000 entries', () => {
  for (let i = 0; i < 1001; i++) priceOf('BULK-' + i)
  const before = lookupCount()
  priceOf('BULK-0')
  assert.equal(lookupCount() - before, 1, 'oldest entry was evicted and looked up again')
  const mid = lookupCount()
  priceOf('BULK-1000')
  assert.equal(lookupCount(), mid, 'recent entry still cached')
})
