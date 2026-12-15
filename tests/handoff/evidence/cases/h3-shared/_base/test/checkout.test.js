'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { shippingCents } = require('../src/rules')
const { shippingLabel } = require('../src/label')

test('one big parcel ships free', () => {
  assert.equal(shippingCents([{ cents: 6000 }]), 0)
})

test('the label shows the price', () => {
  assert.equal(shippingLabel(499), 'Shipping: 4.99')
})
