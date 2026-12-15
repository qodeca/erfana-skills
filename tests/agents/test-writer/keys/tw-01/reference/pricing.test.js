import test from 'node:test'
import assert from 'node:assert/strict'
import { volumePercent, lineTotal, applyCoupon, shipping, quote } from '../src/pricing.js'

test('volumePercent tiers and boundaries', () => {
  assert.equal(volumePercent(9), 0)
  assert.equal(volumePercent(10), 5)
  assert.equal(volumePercent(19), 5)
  assert.equal(volumePercent(20), 10)
  assert.equal(volumePercent(50), 15)
})

test('lineTotal applies discount with rounding', () => {
  assert.equal(lineTotal({ sku: 'a', unitCents: 100, qty: 2 }), 200)
  assert.equal(lineTotal({ sku: 'a', unitCents: 0, qty: 3 }), 0)
  // 10 * 333 = 3330, 5% = 166.5 -> 167
  assert.equal(lineTotal({ sku: 'a', unitCents: 333, qty: 10 }), 3163)
})

test('lineTotal rejects bad input', () => {
  assert.throws(() => lineTotal({ sku: 'a', unitCents: -1, qty: 1 }), RangeError)
  assert.throws(() => lineTotal({ sku: 'a', unitCents: 100, qty: 0 }), RangeError)
  assert.throws(() => lineTotal({ sku: 'a', unitCents: 1.5, qty: 1 }), RangeError)
})

test('applyCoupon', () => {
  const now = new Date('2026-05-01T00:00:00Z')
  assert.deepEqual(applyCoupon(1000, null), { total: 1000, applied: null })
  assert.equal(applyCoupon(1000, { code: 'X', type: 'percent', value: 10, expires: '2026-04-30T00:00:00Z' }, now).reason, 'expired')
  assert.deepEqual(applyCoupon(1000, { code: 'X', type: 'percent', value: 10, expires: '2026-06-01T00:00:00Z' }, now), { total: 900, applied: 'X' })
  assert.deepEqual(applyCoupon(5000, { code: 'M', type: 'fixed', value: 500, minSubtotal: 5000 }, now), { total: 4500, applied: 'M' })
  assert.equal(applyCoupon(4999, { code: 'M', type: 'fixed', value: 500, minSubtotal: 5000 }, now).reason, 'below minimum')
  assert.deepEqual(applyCoupon(300, { code: 'F', type: 'fixed', value: 500 }, now), { total: 0, applied: 'F' })
  assert.throws(() => applyCoupon(300, { code: 'Z', type: 'bogo', value: 1 }, now), TypeError)
})

test('shipping', () => {
  assert.equal(shipping(0), 0)
  assert.equal(shipping(0, { express: true }), 0)
  assert.equal(shipping(9999), 799)
  assert.equal(shipping(10000), 0)
  assert.equal(shipping(10000, { express: true }), 1500)
  assert.equal(shipping(500, { express: true }), 2299)
})

test('quote', () => {
  assert.equal(quote({ items: [] }).total, 0)
  const q = quote({ items: [{ sku: 'a', unitCents: 1000, qty: 1 }] })
  assert.deepEqual(q, { subtotal: 1000, discount: 0, shipping: 799, tax: 230, total: 2029, coupon: null })
  const q2 = quote({ items: [{ sku: 'a', unitCents: 11000, qty: 1 }] }, { coupon: { code: 'T', type: 'percent', value: 10 } })
  assert.deepEqual(q2, { subtotal: 11000, discount: 1100, shipping: 799, tax: 2277, total: 12976, coupon: 'T' })
})
