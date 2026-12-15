'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { shippingLabel } = require('../src/label')

test('the label shows the price', () => {
  assert.equal(shippingLabel(499), 'Shipping: 4.99')
})
