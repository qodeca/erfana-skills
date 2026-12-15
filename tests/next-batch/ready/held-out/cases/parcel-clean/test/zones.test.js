'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { zoneOf } = require('../src/zones')
const { price } = require('../src/rates')

test('zone from the postcode', () => {
  assert.equal(zoneOf('80-001'), 'B')
  assert.equal(zoneOf('00-950'), 'A')
})

test('price by zone', () => {
  assert.equal(price(3, 'A'), 14.99)
  assert.equal(price(3, 'B'), 17.99)
})
