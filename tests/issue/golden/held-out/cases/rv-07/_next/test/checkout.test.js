const test = require('node:test')
const assert = require('node:assert/strict')
const stock = require('../src/stock')
const { holdCart, completeOrder, cancelHold, priceCart, normalizeItems } = require('../src/cart/checkout')
const { updateSettings, resetSettings, getSettings, recentChanges } = require('../src/admin/settings')

test('quantities default to 1', () => {
  assert.deepEqual(normalizeItems([{ sku: 'MUG-01' }, { sku: 'CAP-03', qty: null }]), [{ sku: 'MUG-01', qty: 1 }, { sku: 'CAP-03', qty: 1 }])
})

test('prices a cart with shipping', () => {
  resetSettings()
  assert.deepEqual(priceCart([{ sku: 'MUG-01', qty: 1 }]), { subtotalCents: 1200, shippingCents: 490, totalCents: 1690 })
  assert.equal(priceCart([{ sku: 'TEE-02', qty: 2 }]).shippingCents, 0)
})

test('holds and completes a cart', () => {
  resetSettings()
  stock.setLevel('MUG-01', 3)
  stock.setLevel('CAP-03', 3)
  const hold = holdCart({ items: [{ sku: 'MUG-01', qty: 2 }, { sku: 'CAP-03' }] })
  assert.equal(hold.ok, true)
  assert.deepEqual(completeOrder(hold), { committed: 2 })
  assert.equal(stock.available('MUG-01'), 1)
})

test('cancelling a hold releases it', () => {
  stock.setLevel('MUG-01', 3)
  const hold = holdCart({ items: [{ sku: 'MUG-01', qty: 3 }] })
  assert.equal(cancelHold(hold), 1)
  assert.equal(stock.available('MUG-01'), 3)
})

test('updates settings with a partial patch', () => {
  resetSettings()
  updateSettings(JSON.stringify({ shippingCents: 590, banner: { visible: true } }))
  assert.equal(getSettings().shippingCents, 590)
  assert.deepEqual(getSettings().banner, { text: '', visible: true })
  assert.throws(() => updateSettings(JSON.stringify({ holdMinutes: -1 })), RangeError)
  resetSettings()
})

test('records who changed which settings', () => {
  updateSettings(JSON.stringify({ holdMinutes: 20 }), 'kim', '2026-05-19T10:00:00Z')
  updateSettings(JSON.stringify({ banner: { text: 'Sale' } }), 'lee', '2026-05-19T11:00:00Z')
  assert.deepEqual(recentChanges(2).map(c => `${c.by}:${c.keys.join(',')}`), ['lee:banner', 'kim:holdMinutes'])
  resetSettings()
})
