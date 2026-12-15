const test = require('node:test')
const assert = require('node:assert/strict')
const { Inventory } = require('../src/inventory')

test('adds stock', () => {
  const inv = new Inventory().add('A1', 3).add('A1', 2)
  assert.equal(inv.count('A1'), 5)
})

test('unknown items have no stock', () => {
  assert.equal(new Inventory().count('Z9'), 0)
})

test('rejects bad quantities', () => {
  assert.throws(() => new Inventory().add('A1', 0), RangeError)
  assert.throws(() => new Inventory().add('A1', 1.5), RangeError)
})

test('lists items by sku', () => {
  const inv = new Inventory().add('B2', 1).add('A1', 4)
  assert.deepEqual(inv.list(), [{ sku: 'A1', qty: 4 }, { sku: 'B2', qty: 1 }])
})
