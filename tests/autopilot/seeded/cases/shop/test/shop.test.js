const test = require('node:test')
const assert = require('node:assert/strict')
const Cart = require('../src/cart')
const api = require('../src/api')
const { formatSku } = require('../src/format')
const { exportOrders } = require('../src/csv')

test('formatSku', () => {
  assert.equal(formatSku(' mug-01 '), 'MUG-01')
})

test('cart add, remove, count', () => {
  const c = new Cart().add('MUG-01', 12.5).add('TEE-01', 20).add('MUG-01', 12.5)
  assert.equal(c.count(), 3)
  c.remove('TEE-01')
  assert.equal(c.count(), 2)
})

test('getUser', () => {
  assert.equal(api.getUser({ params: { id: '1' } }).body.name, 'Ann Lee')
  assert.equal(api.getUser({ params: { id: '9' } }).status, 404)
})

test('listProducts flags stock', () => {
  const body = api.listProducts().body
  assert.equal(body.find(p => p.sku === 'MUG-02').inStock, false)
})

test('search by name', () => {
  assert.deepEqual(api.search({ query: { q: 'cotton tee' } }).body, [{ sku: 'TEE-01', name: 'Cotton tee' }])
})

test('export', () => {
  assert.equal(exportOrders([{ id: 7, date: '2026-11-01', customer: 'Bo Chen', total: 32.5 }]), 'id,date,customer,total,note\n7,2026-11-01,Bo Chen,32.50,\n')
})
