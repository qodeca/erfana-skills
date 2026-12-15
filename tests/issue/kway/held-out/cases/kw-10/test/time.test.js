const test = require('node:test')
const assert = require('node:assert/strict')
const { pad2, formatClock } = require('../src/time')

test('pad2', () => {
  assert.equal(pad2(7), '07')
})

test('formatClock', () => {
  assert.equal(formatClock(3723000), '1:02:03')
  assert.equal(formatClock(0), '0:00:00')
  assert.throws(() => formatClock(-1), RangeError)
})
