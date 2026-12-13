const test = require('node:test')
const assert = require('node:assert/strict')
const { ordinal, padNumber } = require('../src/numbers')

test('ordinal suffixes', () => {
  assert.equal(ordinal(1), '1st')
  assert.equal(ordinal(2), '2nd')
  assert.equal(ordinal(3), '3rd')
  assert.equal(ordinal(4), '4th')
  assert.equal(ordinal(11), '11th')
  assert.equal(ordinal(112), '112th')
  assert.equal(ordinal(21), '21st')
})

test('ordinal rejects negatives', () => {
  assert.throws(() => ordinal(-1), RangeError)
})

test('pads numbers', () => {
  assert.equal(padNumber(7, 3), '007')
})
