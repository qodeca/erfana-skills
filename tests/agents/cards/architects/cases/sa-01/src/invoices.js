'use strict'
const crypto = require('node:crypto')

function createInvoice(data, { customerId, amountCents, currency = 'EUR' }) {
  if (!customerId) throw new Error('customerId is required')
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error('amountCents must be a positive integer')
  const invoice = { id: `inv-${crypto.randomUUID().slice(0, 8)}`, customerId, amountCents, currency, status: 'open', createdAt: new Date().toISOString(), paidAt: null }
  data.invoices.push(invoice)
  return invoice
}

function markPaid(data, id, when = new Date()) {
  const inv = data.invoices.find(i => i.id === id)
  if (!inv) throw new Error(`no invoice ${id}`)
  if (inv.status === 'paid') return inv
  inv.status = 'paid'
  inv.paidAt = when.toISOString()
  return inv
}

module.exports = { createInvoice, markPaid }
