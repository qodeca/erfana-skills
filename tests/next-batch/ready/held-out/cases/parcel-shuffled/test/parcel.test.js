'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { isValidPostcode } = require('../src/postcode')
const { price } = require('../src/rates')
const { labelText } = require('../src/label')

test('a valid postcode', () => {
  assert.equal(isValidPostcode('00-950'), true)
})

test('price tiers', () => {
  assert.equal(price(1), 9.99)
  assert.equal(price(3), 14.99)
  assert.equal(price(10), 24.99)
})

test('label lines', () => {
  const t = labelText({ name: 'Ala Nowak', street: 'Polna 1', postcode: '00-950', city: 'Warszawa', tracking: 'pl123' })
  assert.equal(t.split('\n').length, 4)
})
