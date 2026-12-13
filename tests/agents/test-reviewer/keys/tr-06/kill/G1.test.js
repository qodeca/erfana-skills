const { test } = require('node:test')
const assert = require('node:assert/strict')
const { priceCart } = require('../src/discounts.js')

test('a coupon no longer applies at the moment it expires', () => {
  const coupon = { type: 'fixed', value: 10, expiresAt: '2026-03-15T12:00:00Z' }
  assert.equal(priceCart([{ unitPrice: 100, qty: 1 }], [coupon], { now: new Date('2026-03-15T12:00:00Z') }).discount, 0)
})
