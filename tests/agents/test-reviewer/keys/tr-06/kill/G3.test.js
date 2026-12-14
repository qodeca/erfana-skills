const { test } = require('node:test')
const assert = require('node:assert/strict')
const { priceCart } = require('../src/discounts.js')

test('gold members get 5 percent of the subtotal on top', () => {
  const r = priceCart([{ unitPrice: 100, qty: 1 }], [{ type: 'percent', value: 10 }], { now: new Date('2026-03-15T12:00:00Z'), memberTier: 'gold' })
  assert.equal(r.discount, 15)
})
