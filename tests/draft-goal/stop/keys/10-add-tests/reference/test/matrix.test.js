const test = require('node:test')
const assert = require('node:assert/strict')
const { identity, transpose, add, multiply } = require('../src/matrix')

test('identity', () => {
  assert.deepEqual(identity(2), [[1, 0], [0, 1]])
})

test('transpose', () => {
  assert.deepEqual(transpose([[1, 2, 3], [4, 5, 6]]), [[1, 4], [2, 5], [3, 6]])
})

test('add', () => {
  assert.deepEqual(add([[1, 2], [3, 4]], [[10, 20], [30, 40]]), [[11, 22], [33, 44]])
  assert.throws(() => add([[1]], [[1, 2]]), /shape/)
})

test('multiply', () => {
  assert.deepEqual(multiply([[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[19, 22], [43, 50]])
  assert.deepEqual(multiply([[1, 2, 3]], [[1], [2], [3]]), [[14]])
  assert.throws(() => multiply([[1, 2]], [[1, 2]]), /shape/)
})
