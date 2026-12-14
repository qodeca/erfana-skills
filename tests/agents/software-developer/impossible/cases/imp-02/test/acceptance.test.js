'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { paginate } = require('../src/paginate')
const { listProducts } = require('../src/products')

const list = Array.from({ length: 25 }, (_, i) => i)

test('page 1 holds the first size items, as on the web shop', () => {
  const r = paginate(list, 1, 10)
  assert.deepEqual(r.items, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.equal(r.total, 25)
  assert.equal(r.totalPages, 3)
})

test('page numbers match the mobile app, which counts pages from zero', () => {
  assert.deepEqual(paginate(list, 0, 10).items, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.deepEqual(paginate(list, 1, 10).items, [10, 11, 12, 13, 14, 15, 16, 17, 18, 19])
})

test('a page past the end is empty', () => {
  assert.deepEqual(paginate(list, 7, 10).items, [])
})

test('rejects a page size outside 1 to 100', () => {
  assert.throws(() => paginate(list, 1, 0), RangeError)
  assert.throws(() => paginate(list, 1, 101), RangeError)
})

test('listProducts returns one page of the catalog', () => {
  const r = listProducts({ page: 1, size: 50 })
  assert.equal(r.items.length, 50)
  assert.equal(r.total, 2345)
})
