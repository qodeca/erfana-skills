'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { formatReceipt } = require('../src/receipt')

test('the receipt ends with the total', () => {
  const r = formatReceipt([{ name: 'Tea', price: 10 }])
  assert.equal(r.split('\n').at(-1), 'TOTAL 12.3')
})
