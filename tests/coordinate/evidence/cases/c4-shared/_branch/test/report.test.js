'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { stockLine, lowStockLine } = require('../src/report')
const { formatQty } = require('../src/units')

test('a line holds the SKU and the quantity', () => {
  assert.equal(stockLine({ sku: 'A-1', qty: 12 }), 'A-1    12')
})

test('items under the minimum are marked LOW', () => {
  assert.ok(lowStockLine({ sku: 'A-1', qty: 2 }, 5).endsWith(' LOW'))
})

test('weights show one decimal and kg', () => {
  assert.equal(formatQty(2.25, 'kg'), '2.3 kg')
})

test('counts show as they are', () => {
  assert.equal(formatQty(4, 'pcs'), '4')
})
