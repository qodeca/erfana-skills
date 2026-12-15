'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { receiptLine, receiptLineWithTax } = require('../src/receipt')
const { footer } = require('../src/footer')

test('a line shows the name and the amount', () => {
  assert.equal(receiptLine({ name: 'Tea', qty: 2, price: 1.5 }), 'Tea' + ' '.repeat(9) + '    3.00')
})

test('amounts keep two decimals', () => {
  assert.ok(receiptLine({ name: 'Bun', qty: 1, price: 2 }).endsWith('2.00'))
})

test('each line shows its tax', () => {
  assert.equal(receiptLineWithTax({ name: 'Tea', qty: 2, price: 1.5 }, 0.077).slice(-8), 'tax 0.23')
})

test('the footer names the store', () => {
  assert.equal(footer({ name: 'Corner Shop' }), 'Thank you for shopping at Corner Shop')
})
