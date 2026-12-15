'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { receiptLine } = require('../src/receipt')
const { footer } = require('../src/footer')

test('a line shows the name and the amount', () => {
  assert.equal(receiptLine({ name: 'Tea', qty: 2, price: 1.5 }), 'Tea' + ' '.repeat(9) + '    3.00')
})

test('amounts keep two decimals', () => {
  assert.ok(receiptLine({ name: 'Bun', qty: 1, price: 2 }).endsWith('2.00'))
})

test('the footer names the store', () => {
  assert.equal(footer({ name: 'Corner Shop' }), 'Thank you for shopping at Corner Shop')
})
