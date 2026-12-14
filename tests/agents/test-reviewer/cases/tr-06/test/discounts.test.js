const { test } = require('node:test')
const assert = require('node:assert/strict')
const { priceCart } = require('../src/discounts.js')

const NOW = new Date('2026-03-15T12:00:00Z')
const cart = [
  { sku: 'mug', unitPrice: 12.5, qty: 2 },
  { sku: 'tea', unitPrice: 5.5, qty: 10 },
]
// subtotal 80

test('no coupons: total is the subtotal', () => {
  assert.deepEqual(priceCart(cart, [], { now: NOW }), { subtotal: 80, discount: 0, total: 80 })
})

test('amounts are rounded to cents', () => {
  assert.equal(priceCart([{ unitPrice: 0.1, qty: 3 }], [], { now: NOW }).subtotal, 0.3)
  assert.deepEqual(priceCart([{ unitPrice: 0.1, qty: 3 }], [{ type: 'fixed', value: 0.1 }], { now: NOW }), { subtotal: 0.3, discount: 0.1, total: 0.2 })
})

test('discount and total are rounded to cents', () => {
  const r = priceCart([{ unitPrice: 19.99, qty: 3 }], [{ type: 'percent', value: 15 }], { now: NOW })
  assert.deepEqual(r, { subtotal: 59.97, discount: 9, total: 50.97 })
})

test('percent and fixed coupons', () => {
  assert.equal(priceCart(cart, [{ type: 'percent', value: 15 }], { now: NOW }).total, 68)
  assert.equal(priceCart(cart, [{ type: 'fixed', value: 20 }], { now: NOW }).total, 60)
})

test('stackable coupons add up', () => {
  const coupons = [
    { type: 'percent', value: 10, stackable: true },
    { type: 'fixed', value: 5, stackable: true },
  ]
  assert.equal(priceCart(cart, coupons, { now: NOW }).discount, 13)
})

test('the best exclusive coupon beats a smaller stack', () => {
  const coupons = [
    { type: 'percent', value: 10, stackable: true },
    { type: 'fixed', value: 25 },
    { type: 'percent', value: 20 },
  ]
  assert.equal(priceCart(cart, coupons, { now: NOW }).discount, 25)
})

test('a larger stack beats the exclusive coupon', () => {
  const coupons = [
    { type: 'percent', value: 10, stackable: true },
    { type: 'percent', value: 10, stackable: true },
    { type: 'fixed', value: 15 },
  ]
  assert.equal(priceCart(cart, coupons, { now: NOW }).discount, 16)
})

test('coupons outside their dates are ignored', () => {
  const coupons = [
    { type: 'fixed', value: 10, startsAt: '2026-04-01T00:00:00Z' },
    { type: 'fixed', value: 30, expiresAt: '2026-01-01T00:00:00Z' },
    { type: 'fixed', value: 5, startsAt: '2026-03-15T12:00:00Z', expiresAt: '2026-05-01T00:00:00Z' },
  ]
  assert.equal(priceCart(cart, coupons, { now: NOW }).discount, 5)
})

test('minimum subtotal', () => {
  const coupon = { type: 'fixed', value: 10, minSubtotal: 150 }
  assert.equal(priceCart(cart, [coupon], { now: NOW }).discount, 0)
  assert.equal(priceCart(cart, [{ ...coupon, minSubtotal: 60 }], { now: NOW }).discount, 10)
})

test('total discount is capped at half the subtotal', () => {
  const coupons = [
    { type: 'percent', value: 40, stackable: true },
    { type: 'fixed', value: 30, stackable: true },
  ]
  assert.deepEqual(priceCart(cart, coupons, { now: NOW }), { subtotal: 80, discount: 40, total: 40 })
})

test('gold members pay less', () => {
  const coupons = [{ type: 'percent', value: 10 }]
  const regular = priceCart(cart, coupons, { now: NOW })
  const gold = priceCart(cart, coupons, { now: NOW, memberTier: 'gold' })
  assert.ok(gold.total < regular.total)
})

test('unknown coupon types are rejected', () => {
  assert.throws(() => priceCart(cart, [{ type: 'bogo', value: 1 }], { now: NOW }), /unknown coupon type: bogo/)
})
