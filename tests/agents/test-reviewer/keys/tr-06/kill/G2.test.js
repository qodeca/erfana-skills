const { test } = require('node:test')
const assert = require('node:assert/strict')
const { priceCart } = require('../src/discounts.js')

test('a subtotal equal to the minimum qualifies', () => {
  const coupon = { type: 'fixed', value: 10, minSubtotal: 100 }
  assert.equal(priceCart([{ unitPrice: 100, qty: 1 }], [coupon], { now: new Date('2026-03-15T12:00:00Z') }).discount, 10)
})
