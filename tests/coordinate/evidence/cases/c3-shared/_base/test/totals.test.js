'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { invoiceTotal } = require('../src/totals')

test('a total adds every line', () => {
  assert.equal(invoiceTotal([{ qty: 2, unit: 5 }, { qty: 1, unit: 0.5 }]), 10.5)
})

test('an empty invoice totals zero', () => {
  assert.equal(invoiceTotal([]), 0)
})
