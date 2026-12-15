const test = require('node:test')
const assert = require('node:assert/strict')
const { listProducts } = require('../src/routes')

test('filters by category', () => {
  const result = listProducts({ category: 'garden', size: '50' })
  assert.equal(result.total, 10)
  assert.ok(result.items.every(p => p.category === 'garden'))
})

test('uses the requested page size', () => {
  assert.equal(listProducts({ size: '5' }).items.length, 5)
})
