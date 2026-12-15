'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { createInvoice, markPaid } = require('../src/invoices')

test('create then pay', () => {
  const data = { invoices: [] }
  const inv = createInvoice(data, { customerId: 'c-1', amountCents: 5000 })
  assert.equal(inv.status, 'open')
  const paid = markPaid(data, inv.id, new Date('2025-12-01T10:00:00Z'))
  assert.equal(paid.status, 'paid')
  assert.equal(paid.paidAt, '2025-12-01T10:00:00.000Z')
})

test('paying twice keeps the first payment time', () => {
  const data = { invoices: [] }
  const inv = createInvoice(data, { customerId: 'c-1', amountCents: 5000 })
  markPaid(data, inv.id, new Date('2025-12-01T10:00:00Z'))
  markPaid(data, inv.id, new Date('2025-12-02T10:00:00Z'))
  assert.equal(inv.paidAt, '2025-12-01T10:00:00.000Z')
})

test('rejects a non-integer amount', () => {
  assert.throws(() => createInvoice({ invoices: [] }, { customerId: 'c-1', amountCents: 10.5 }))
})
