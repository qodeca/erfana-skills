const test = require('node:test')
const assert = require('node:assert/strict')
const { padLeft, percent } = require('../src/format')

test('pads on the left', () => {
  assert.equal(padLeft(42, 5), '   42')
})

test('rounds percentages', () => {
  assert.equal(percent(1, 3), '33%')
  assert.equal(percent(2, 3), '67%')
})

test('a zero total is 0%', () => {
  assert.equal(percent(0, 0), '0%')
})
