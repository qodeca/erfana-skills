const test = require('node:test')
const assert = require('node:assert/strict')
const { sum, mean, range } = require('../src/stats')

test('sum of an empty array is 0', () => {
  assert.equal(sum([]), 0)
})

test('mean', () => {
  assert.equal(mean([1, 2, 3, 4]), 2.5)
})

test('mean rejects an empty array', () => {
  assert.throws(() => mean([]), RangeError)
})

test('mean rejects non-numbers', () => {
  assert.throws(() => mean([1, 'a']), TypeError)
})

test('range', () => {
  assert.deepEqual(range([3, -1, 7]), { min: -1, max: 7 })
})
