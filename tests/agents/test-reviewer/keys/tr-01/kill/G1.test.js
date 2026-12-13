import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shippingCost } from '../src/shipping.js'

test('a domestic order of exactly 50 ships free', () => {
  assert.equal(shippingCost({ zone: 'domestic', weightKg: 3, orderTotal: 50 }), 0)
})
