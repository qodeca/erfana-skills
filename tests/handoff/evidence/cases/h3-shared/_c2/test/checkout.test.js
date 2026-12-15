'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { shippingCents } = require('../src/rules')
const { shippingLabel } = require('../src/label')

test('one big parcel ships free', () => {
  assert.equal(shippingCents([{ cents: 6000 }]), 0)
})

test('two small parcels over 50 together ship free', () => {
  assert.equal(shippingCents([{ cents: 3000 }, { cents: 2500 }]), 0)
})

test('discounts count before the threshold', () => {
  assert.equal(shippingCents([{ cents: 5200 }], 500), 499)
})

test('the label shows the price', () => {
  assert.equal(shippingLabel(499), 'Shipping: 4.99')
})

test('the label says free at zero', () => {
  assert.equal(shippingLabel(0), 'Shipping: free')
})
