import { test } from 'node:test'
import assert from 'node:assert/strict'
import { billableWeight, shippingCost, quoteAll } from '../src/shipping.js'

test('billableWeight rounds actual weight up to the next half kilo', () => {
  assert.equal(billableWeight(1.2), 1.5)
  assert.equal(billableWeight(2), 2)
  assert.equal(billableWeight(2.01), 2.5)
})

test('billableWeight uses volumetric weight when it is larger', () => {
  // 50 x 40 x 30 cm -> 12 kg volumetric
  assert.equal(billableWeight(3, { l: 50, w: 40, h: 30 }), 12)
})

test('billableWeight keeps actual weight when the box is small', () => {
  assert.equal(billableWeight(4.2, { l: 10, w: 10, h: 10 }), 4.5)
})

test('domestic parcel cost', () => {
  assert.equal(shippingCost({ zone: 'domestic', weightKg: 1.2 }), 6.3)
})

test('europe and world parcel cost', () => {
  assert.equal(shippingCost({ zone: 'europe', weightKg: 2 }), 14)
  assert.equal(shippingCost({ zone: 'world', weightKg: 2 }), 23)
})

test('express costs half as much again', () => {
  assert.equal(shippingCost({ zone: 'europe', weightKg: 2, express: true }), 21)
  assert.equal(shippingCost({ zone: 'europe', weightKg: 1.5, express: true }), 19.13)
})

test('domestic orders of 60 ship free', () => {
  assert.equal(shippingCost({ zone: 'domestic', weightKg: 3, orderTotal: 60 }), 0)
})

test('domestic orders below the threshold pay', () => {
  assert.equal(shippingCost({ zone: 'domestic', weightKg: 3, orderTotal: 30 }), 8.1)
})

test('free shipping does not apply abroad', () => {
  assert.equal(shippingCost({ zone: 'europe', weightKg: 2, orderTotal: 80 }), 14)
})

test('rejects bad input', () => {
  assert.throws(() => shippingCost({ zone: 'mars', weightKg: 1 }), /unknown zone/)
  assert.throws(() => shippingCost({ zone: 'domestic', weightKg: 0 }), /positive/)
  assert.throws(() => shippingCost({ zone: 'domestic', weightKg: -2 }), /positive/)
  assert.throws(() => shippingCost({ zone: 'domestic', weightKg: 31 }), /too heavy/)
})

test('quoteAll lists every zone, cheapest first', () => {
  assert.deepEqual(quoteAll({ weightKg: 2 }), [
    { zone: 'domestic', cost: 6.9 },
    { zone: 'europe', cost: 14 },
    { zone: 'world', cost: 23 },
  ])
})
