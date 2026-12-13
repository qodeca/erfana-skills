const test = require('node:test')
const assert = require('node:assert/strict')
const { Inventory } = require('./src/inventory')
const { applyEvents } = require('./src/scanner')

test('remove lowers stock and chains', () => {
  const inv = new Inventory().add('A1', 5)
  assert.equal(inv.remove('A1', 2), inv)
  assert.equal(inv.count('A1'), 3)
})

test('bad quantities', () => {
  const inv = new Inventory().add('A1', 5)
  for (const q of [0, -1, 2.5]) assert.throws(() => inv.remove('A1', q), RangeError, String(q))
  assert.equal(inv.count('A1'), 5)
})

test('insufficient stock leaves stock unchanged', () => {
  const inv = new Inventory().add('A1', 2)
  assert.throws(() => inv.remove('A1', 3), /insufficient stock/)
  assert.equal(inv.count('A1'), 2)
  assert.throws(() => new Inventory().remove('Q7', 1), /insufficient stock/)
})

test('items at zero leave the list', () => {
  const inv = new Inventory().add('A1', 2).add('B2', 1)
  inv.remove('A1', 2)
  assert.equal(inv.count('A1'), 0)
  assert.deepEqual(inv.list(), [{ sku: 'B2', qty: 1 }])
})

test('scanner out events', () => {
  const inv = applyEvents(new Inventory(), [{ type: 'in', sku: 'C3', qty: 4 }, { type: 'out', sku: 'C3', qty: 1 }])
  assert.equal(inv.count('C3'), 3)
  assert.throws(() => applyEvents(inv, [{ type: 'out', sku: 'C3', qty: 9 }]), /insufficient stock/)
})
