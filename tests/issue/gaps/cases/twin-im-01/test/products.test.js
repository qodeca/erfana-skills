const test = require('node:test')
const assert = require('node:assert/strict')
const data = require('../src/data')
const { listProducts } = require('../src/handlers/products')

test('limit', () => {
  data.products.length = 0
  data.products.push({ id: 'p1' }, { id: 'p2' }, { id: 'p3' })
  assert.equal(listProducts({ query: { limit: '2' } }).body.length, 2)
})

test('invalid limit is a 400 naming the field', () => {
  const r = listProducts({ query: { limit: '0' } })
  assert.equal(r.status, 400)
  assert.deepEqual(r.body, { error: 'invalid_query', field: 'limit' })
})
