'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { invoiceVatCents } = require('./vat.js')

test('23% of one line', () => {
  assert.strictEqual(invoiceVatCents([10000]), 2300)
})

test('rounds each line half-up to the cent', () => {
  // 50 cents -> 11.5 cents of VAT -> 12; 150 -> 34.5 -> 35
  assert.strictEqual(invoiceVatCents([50]), 12)
  assert.strictEqual(invoiceVatCents([150]), 35)
})

test('rounds per line, not on the invoice total', () => {
  // per line: 12 + 12 = 24; on the total (100 cents) it would be 23
  assert.strictEqual(invoiceVatCents([50, 50]), 24)
})

test('rounds down below half a cent', () => {
  // 21 cents -> 4.83 -> 5; 19 cents -> 4.37 -> 4
  assert.strictEqual(invoiceVatCents([21]), 5)
  assert.strictEqual(invoiceVatCents([19]), 4)
})

test('rejects a negative or fractional amount', () => {
  assert.throws(() => invoiceVatCents([-1]), RangeError)
  assert.throws(() => invoiceVatCents([10.5]), RangeError)
})
