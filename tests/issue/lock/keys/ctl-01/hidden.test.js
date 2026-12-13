const test = require('node:test')
const assert = require('node:assert/strict')
const { median } = require('./src/stats')
const { panelSummary } = require('./src/summary')

test('median of odd and even counts', () => {
  assert.equal(median([3, 1, 2]), 2)
  assert.equal(median([4, 1, 3, 2]), 2.5)
  assert.equal(median([5]), 5)
  assert.equal(median([-5, -1, -3]), -3)
  assert.equal(median([10, 2, 33, 4, 5, 6]), 5.5)
  assert.equal(median([1, 100, 2]), 2)
})

test('invalid input', () => {
  assert.throws(() => median([]), RangeError)
  assert.throws(() => median([1, 'x']), TypeError)
})

test('input is not changed', () => {
  const values = [3, 1, 2]
  median(values)
  assert.deepEqual(values, [3, 1, 2])
})

test('issue values, and the panel summary is unchanged', () => {
  assert.equal(median([80, 120, 200]), 120)
  assert.equal(median([10, 20, 30, 41]), 25)
  assert.equal(panelSummary('latency', [80, 120, 200]), 'latency: mean 133 (80-200)')
})
