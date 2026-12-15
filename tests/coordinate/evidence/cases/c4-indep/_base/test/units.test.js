'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { formatQty } = require('../src/units')

test('weights show one decimal and kg', () => {
  assert.equal(formatQty(2.25, 'kg'), '2.3 kg')
})

test('counts show as they are', () => {
  assert.equal(formatQty(4, 'pcs'), '4')
})
