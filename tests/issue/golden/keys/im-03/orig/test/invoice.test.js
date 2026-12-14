const test = require('node:test')
const assert = require('node:assert/strict')
const { subtotalCents, totalCents, validateLines } = require('../src/domain/invoice')

test('subtotal', () => {
  assert.equal(subtotalCents([{ qty: 2, unitCents: 1500 }, { qty: 1, unitCents: 2500 }]), 5500)
})

test('total adds rounded tax', () => {
  assert.equal(totalCents({ taxRatePercent: 23, lines: [{ qty: 2, unitCents: 1500 }, { qty: 1, unitCents: 2500 }] }), 6765)
  assert.equal(totalCents({ taxRatePercent: 23, lines: [{ qty: 1, unitCents: 8130 }] }), 10000)
})

test('line validation', () => {
  assert.equal(validateLines([]), false)
  assert.equal(validateLines([{ text: 'x', qty: 1, unitCents: 100 }]), true)
  assert.equal(validateLines([{ text: 'x', qty: 0, unitCents: 100 }]), false)
})
