const test = require('node:test')
const assert = require('node:assert/strict')
const { Inventory } = require('../src/inventory')
const { applyEvents } = require('../src/scanner')

test('applies incoming stock', () => {
  const inv = applyEvents(new Inventory(), [{ type: 'in', sku: 'A1', qty: 2 }, { type: 'in', sku: 'A1', qty: 1 }])
  assert.equal(inv.count('A1'), 3)
})

test('rejects unknown events', () => {
  assert.throws(() => applyEvents(new Inventory(), [{ type: 'lost', sku: 'A1', qty: 1 }]), /unknown event type/)
})
