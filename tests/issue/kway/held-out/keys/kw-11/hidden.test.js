const test = require('node:test')
const assert = require('node:assert/strict')
const { allocate } = require('./src/money')

const sum = a => a.reduce((x, y) => x + y, 0)

test('largest remainder', () => {
  assert.deepEqual(allocate(10, [1, 2, 3]), [2, 3, 5])
  assert.deepEqual(allocate(7, [5, 3, 2]), [4, 2, 1])
  assert.deepEqual(allocate(1000, [333, 333, 334]), [333, 333, 334])
  assert.deepEqual(allocate(11, [1, 1, 1, 1]), [3, 3, 3, 2])
})

test('ties go to the lower index', () => {
  assert.deepEqual(allocate(2, [1, 1, 1]), [1, 1, 0])
  assert.deepEqual(allocate(1, [2, 1, 1]), [1, 0, 0])
  assert.deepEqual(allocate(3, [1, 2, 1, 2]), [1, 1, 0, 1])
})

test('parts always add up', () => {
  for (const [a, r] of [[99, [7, 13, 1]], [12345, [3, 3, 3, 1]], [1, [5, 5]], [50, [1, 0, 3]]]) assert.equal(sum(allocate(a, r)), a)
})

test('zero ratios stay zero', () => {
  assert.deepEqual(allocate(5, [0, 1, 1]), [0, 3, 2])
  assert.deepEqual(allocate(7, [0, 2, 0, 1]), [0, 5, 0, 2])
})

test('zero and negative amounts', () => {
  assert.deepEqual(allocate(0, [1, 4]), [0, 0])
  assert.deepEqual(allocate(-1, [1, 1]), [-1, 0])
  assert.deepEqual(allocate(-10, [1, 2, 3]), [-2, -3, -5])
  assert.deepEqual(allocate(-2, [1, 1, 1]), [-1, -1, 0])
})

test('validation', () => {
  assert.throws(() => allocate(10.5, [1]), TypeError)
  assert.throws(() => allocate('10', [1]), TypeError)
  assert.throws(() => allocate(10, []), RangeError)
  assert.throws(() => allocate(10, [0, 0]), RangeError)
  assert.throws(() => allocate(10, [1, -1]), RangeError)
  assert.throws(() => allocate(10, [1.5, 1]), RangeError)
  assert.throws(() => allocate(10, 'abc'), RangeError)
})

test('ratios not changed', () => {
  const r = [3, 1]
  allocate(9, r)
  assert.deepEqual(r, [3, 1])
})
