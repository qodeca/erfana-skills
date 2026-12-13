'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { applyCode } = require('../src/discounts')
const { total } = require('../src/cart')

const cart = () => ({ items: [{ sku: 'A', priceCents: 5000, qty: 2 }], shippingCents: 900 })

test('SAVE10 takes 10 percent off the items', () => {
  const c = applyCode(cart(), 'SAVE10')
  assert.equal(total(c), 10000 - 1000 + 900)
  assert.equal(c.appliedCode, 'SAVE10')
})

test('FREESHIP removes shipping', () => {
  assert.equal(total(applyCode(cart(), 'FREESHIP')), 10000)
})

test('ignores spaces around a code', () => {
  assert.equal(applyCode(cart(), '  SAVE10 ').appliedCode, 'SAVE10')
})

test('codes in the wrong letter case are rejected', () => {
  assert.throws(() => applyCode(cart(), 'save10'), /Unknown code/)
  assert.throws(() => applyCode(cart(), 'FreeShip'), /Unknown code/)
})

test('one code per cart', () => {
  assert.throws(() => applyCode(applyCode(cart(), 'SAVE10'), 'FREESHIP'), /already applied/)
})
