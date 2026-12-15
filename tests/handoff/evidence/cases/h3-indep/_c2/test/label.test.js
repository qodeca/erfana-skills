'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { shippingLabel } = require('../src/label')

test('the label shows the price', () => {
  assert.equal(shippingLabel(499), 'Shipping: 4.99')
})

test('the label says free at zero', () => {
  assert.equal(shippingLabel(0), 'Shipping: free')
})
