const test = require('node:test')
const assert = require('node:assert/strict')
const { pageCount, parsePaging, pageLinks, paginate, describeRange } = require('../src/paginate.js')

test('pageCount', () => {
  assert.equal(pageCount(0, 20), 1)
  assert.equal(pageCount(40, 20), 2)
  assert.equal(pageCount(41, 20), 3)
})

test('parsePaging defaults and limits', () => {
  assert.deepEqual(parsePaging({}, 45), { page: 1, perPage: 20, pages: 3, offset: 0, limit: 20 })
  assert.equal(parsePaging({ perPage: '0' }, 45).perPage, 20)
  assert.equal(parsePaging({ perPage: 'abc' }, 45).perPage, 20)
  assert.equal(parsePaging({ perPage: '500' }, 1000).perPage, 100)
  assert.equal(parsePaging({ page: '-3' }, 45).page, 1)
  assert.equal(parsePaging({ page: 'x' }, 45).page, 1)
})

test('parsePaging clamps the page and computes the last partial page', () => {
  assert.deepEqual(parsePaging({ page: '99' }, 45), { page: 3, perPage: 20, pages: 3, offset: 40, limit: 5 })
  assert.deepEqual(parsePaging({ page: '2', perPage: '10' }, 45), { page: 2, perPage: 10, pages: 5, offset: 10, limit: 10 })
  assert.deepEqual(parsePaging({}, 0), { page: 1, perPage: 20, pages: 1, offset: 0, limit: 0 })
})

test('pageLinks', () => {
  assert.deepEqual(pageLinks(1, 1), [1])
  assert.deepEqual(pageLinks(5, 10), [1, 2, 3, 4, 5, 6, 7, null, 10])
  assert.deepEqual(pageLinks(6, 12), [1, null, 4, 5, 6, 7, 8, null, 12])
  assert.deepEqual(pageLinks(6, 12, 1), [1, null, 5, 6, 7, null, 12])
})

test('paginate', () => {
  const items = Array.from({ length: 45 }, (_, i) => i + 1)
  const last = paginate(items, { page: '3' })
  assert.deepEqual(last.items, [41, 42, 43, 44, 45])
  assert.equal(last.hasPrev, true)
  assert.equal(last.hasNext, false)
  const first = paginate(items, {})
  assert.equal(first.hasPrev, false)
  assert.equal(first.hasNext, true)
  assert.deepEqual(first.links, [1, 2, 3])
})

test('describeRange', () => {
  assert.equal(describeRange({ page: 1, perPage: 20 }, 0), 'No results')
  assert.equal(describeRange({ page: 3, perPage: 20 }, 45), '41-45 of 45')
  assert.equal(describeRange({ page: 3, perPage: 20 }, 41), '41 of 41')
})
