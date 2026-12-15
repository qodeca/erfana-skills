'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { cartTotal } = require('../src/cart')
const { invoiceLines } = require('../src/invoice')

test('cart total with VAT', () => {
  assert.equal(cartTotal([{ price: 10, qty: 2 }], { vatPercent: 23 }), 24.6)
})

test('discount before VAT', () => {
  assert.equal(cartTotal([{ price: 100, qty: 1 }], { discountPercent: 10, vatPercent: 0 }), 90)
})

test('invoice lines in minor units', () => {
  assert.deepEqual(invoiceLines([{ sku: 'A', price: 2.5, qty: 2 }], 23), [{ sku: 'A', netMinor: 500, vatMinor: 115 }])
})
