'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { stockLine, lowStockLine } = require('../src/report')

test('a line holds the SKU and the quantity', () => {
  assert.equal(stockLine({ sku: 'A-1', qty: 12 }), 'A-1    12')
})

test('items under the minimum are marked LOW', () => {
  assert.ok(lowStockLine({ sku: 'A-1', qty: 2 }, 5).endsWith(' LOW'))
})
