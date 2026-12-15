'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { receiptLine } = require('../src/receipt')

test('prints the item name', () => {
  assert.ok(receiptLine({ name: 'Coffee', amount: 350, currency: 'USD' }).startsWith('Coffee '))
})
