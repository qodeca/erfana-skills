'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { lineTotal, total, applyCode } = require('../src/price')

test('standard VAT is added', () => {
  assert.equal(lineTotal({ price: 10 }), 12.3)
})

test('food VAT is added', () => {
  assert.equal(lineTotal({ price: 10, vat: 'food' }), 10.8)
})

test('total adds the lines', () => {
  assert.equal(total([{ price: 10 }, { price: 10, vat: 'food' }]), 23.1)
})

test('SAVE10 takes 10% off', () => {
  assert.equal(applyCode(50, 'SAVE10'), 45)
})
