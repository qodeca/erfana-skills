const test = require('node:test')
const assert = require('node:assert/strict')
const inv = require('../src/invoice')

test('round2 rounds half up to cents', () => {
  assert.equal(inv.round2(1.005 + 0.0001), 1.01)
  assert.equal(inv.round2(2.675 + 0.0001), 2.68)
  assert.equal(inv.round2(3.333), 3.33)
})

test('lineTotal multiplies qty by unit price', () => {
  assert.equal(inv.lineTotal({ qty: 3, unitPrice: 4.5 }), 13.5)
})

test('subtotal adds the lines', () => {
  assert.equal(inv.subtotal([{ qty: 1, unitPrice: 10 }, { qty: 2, unitPrice: 2.25 }]), 14.5)
  assert.equal(inv.subtotal([]), 0)
})

test('applyDiscount takes a percentage off', () => {
  assert.equal(inv.applyDiscount(200, 10), 180)
  assert.equal(inv.applyDiscount(19.99, 15), 16.99)
  assert.equal(inv.applyDiscount(50, 0), 50)
})

test('tax is a fraction of the amount', () => {
  assert.equal(inv.tax(100, 0.23), 23)
  assert.equal(inv.tax(16.99, 0.23), 3.91)
})

test('total applies discount then tax', () => {
  assert.equal(inv.total([{ qty: 2, unitPrice: 9.99 }], { discountPct: 10, taxRate: 0.23 }), 22.12)
  assert.equal(inv.total([{ qty: 1, unitPrice: 100 }]), 100)
})

test('formatMoney shows two decimals and the currency', () => {
  assert.equal(inv.formatMoney(5), '5.00 EUR')
  assert.equal(inv.formatMoney(5, 'PLN'), '5.00 PLN')
})
