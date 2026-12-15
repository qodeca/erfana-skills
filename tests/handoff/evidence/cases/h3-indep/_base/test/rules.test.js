'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { shippingCents } = require('../src/rules')

test('one big parcel ships free', () => {
  assert.equal(shippingCents([{ cents: 6000 }]), 0)
})
