const test = require('node:test')
const assert = require('node:assert/strict')
const { paginate } = require('../src/paginate')

const items = Array.from({ length: 25 }, (_, i) => i + 1)

test('the first page is page 1', () => {
  assert.deepEqual(paginate(items, 1).items, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
})

test('returns a partial last page', () => {
  assert.deepEqual(paginate(items, 3).items, [21, 22, 23, 24, 25])
})

test('returns no items past the end', () => {
  assert.deepEqual(paginate(items, 4).items, [])
})

test('reports totals', () => {
  const result = paginate(items, 1, 10)
  assert.equal(result.total, 25)
  assert.equal(result.totalPages, 3)
  assert.equal(result.page, 1)
})

test('rejects page 0 and negative pages', () => {
  assert.throws(() => paginate(items, 0), RangeError)
  assert.throws(() => paginate(items, -1), RangeError)
})

test('rejects a page size below 1', () => {
  assert.throws(() => paginate(items, 1, 0), RangeError)
})
