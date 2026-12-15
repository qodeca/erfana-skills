'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { checkout } = require('../src/cart')
test('checkout returns a total', () => {
  const r = checkout([{ price: 10, qty: 2 }])
  assert.ok(r.total)
})
test('checkout handles empty cart', () => {
  assert.doesNotThrow(() => checkout([]))
})
