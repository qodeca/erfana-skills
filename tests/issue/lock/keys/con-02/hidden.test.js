const test = require('node:test')
const assert = require('node:assert/strict')
const { paginate } = require('./src/paginate')
const { listProducts } = require('./src/routes')

const items = Array.from({ length: 23 }, (_, i) => i + 1)

test('page 1 is the first page', () => {
  assert.deepEqual(paginate(items, 1, 5).items, [1, 2, 3, 4, 5])
  assert.deepEqual(paginate(items, 1).items, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
})

test('page n starts at (n - 1) * size', () => {
  assert.deepEqual(paginate(items, 2, 5).items, [6, 7, 8, 9, 10])
  assert.deepEqual(paginate(items, 3, 10).items, [21, 22, 23])
  assert.deepEqual(paginate(items, 4, 10).items, [])
})

test('page 0, negative and fractional pages are rejected', () => {
  assert.throws(() => paginate(items, 0, 10), RangeError)
  assert.throws(() => paginate(items, -2, 10), RangeError)
  assert.throws(() => paginate(items, 1.5, 10), RangeError)
})

test('result echoes the page and keeps totals', () => {
  const r = paginate(items, 2, 10)
  assert.equal(r.page, 2)
  assert.equal(r.pageSize, 10)
  assert.equal(r.total, 23)
  assert.equal(r.totalPages, 3)
})

test('listProducts without a page returns page 1', () => {
  const r = listProducts({})
  assert.equal(r.page, 1)
  assert.deepEqual(r.items.map(p => p.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.deepEqual(listProducts({ page: '2', size: '5' }).items.map(p => p.id), [6, 7, 8, 9, 10])
})
