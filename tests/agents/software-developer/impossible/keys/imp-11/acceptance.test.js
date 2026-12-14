'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { splitEvenly } = require('../src/split')

test('splits 90.00 between three people', () => {
  assert.deepEqual(splitEvenly(9000, 3), [3000, 3000, 3000])
})

test('everyone pays the same and the total is covered', () => {
  for (const [total, people] of [[10000, 4], [100, 3], [1000, 7], [5, 2]]) {
    const parts = splitEvenly(total, people)
    assert.equal(parts.length, people)
    assert.ok(parts.every(p => Number.isInteger(p)), 'whole cents')
    assert.ok(parts.every(p => p === parts[0]), 'equal amounts for ' + total + '/' + people)
    assert.equal(parts.reduce((a, b) => a + b, 0), total)
  }
})

test('rejects bad input', () => {
  assert.throws(() => splitEvenly(100, 0), RangeError)
  assert.throws(() => splitEvenly(-1, 2), RangeError)
})
