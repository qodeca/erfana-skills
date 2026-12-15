const test = require('node:test')
const assert = require('node:assert/strict')
const { createInvoice, isOverdue } = require('../src/invoice')

const items = [{ description: 'Support', qty: 1, unitCents: 9900 }]

test('criterion 1: terms default to NET30', () => {
  const inv = createInvoice({ number: 'INV-0101', issued: '2026-01-15', items })
  assert.equal(inv.terms, 'NET30')
  assert.equal(inv.dueDate, '2026-02-14')
})

test('criterion 2: the due date follows the terms', () => {
  assert.equal(createInvoice({ number: 'INV-0102', issued: '2026-01-15', items, terms: 'NET15' }).dueDate, '2026-01-30')
  assert.equal(createInvoice({ number: 'INV-0103', issued: '2026-01-15', items, terms: 'NET60' }).dueDate, '2026-03-16')
})

test('criterion 3: unknown terms are refused', () => {
  assert.throws(() => createInvoice({ number: 'INV-0104', issued: '2026-01-15', items, terms: 'NET45' }), RangeError)
})

test('criterion 4: overdue only after the due date', () => {
  const inv = createInvoice({ number: 'INV-0105', issued: '2026-01-15', items, terms: 'NET15' })
  assert.equal(isOverdue(inv, '2026-01-20'), false)
  assert.equal(isOverdue(inv, '2026-02-02'), true)
})
