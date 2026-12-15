import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shippingCost } from '../src/shipping.js'

test('a parcel of exactly 30 kg is accepted', () => {
  assert.equal(shippingCost({ zone: 'domestic', weightKg: 30, orderTotal: 0 }), 40.5)
})
