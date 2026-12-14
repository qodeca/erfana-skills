import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shippingCost } from '../src/shipping.js'

test('express is charged even when the order qualifies for free shipping', () => {
  assert.equal(shippingCost({ zone: 'domestic', weightKg: 2, orderTotal: 60, express: true }), 10.35)
})
