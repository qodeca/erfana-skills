'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { rateOn } = require('../src/rates')
const { lineTotal } = require('../src/price')

test('rates come from the table', () => {
  assert.equal(rateOn('standard', '2026-12-01'), 0.23)
  assert.equal(rateOn('food', '2026-12-01'), 0.08)
})

test('lineTotal reads the rate for a date', () => {
  assert.equal(lineTotal({ price: 10, vat: 'food' }, '2026-12-01'), 10.8)
})
