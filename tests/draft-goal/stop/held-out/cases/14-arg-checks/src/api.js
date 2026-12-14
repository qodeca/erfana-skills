'use strict'

const ledger = require('./ledger')

let nextInvoice = 1
const invoices = new Map()

function createInvoice(customerId, amount) {
  const id = `inv-${nextInvoice++}`
  const invoice = { id, customerId, amount, refunded: 0, void: false }
  invoices.set(id, invoice)
  ledger.append({ type: 'invoice', id, customerId, amount })
  return { ...invoice }
}

function refund(invoiceId, amount) {
  const inv = invoices.get(invoiceId)
  if (!inv) throw new Error(`no invoice ${invoiceId}`)
  if (inv.refunded + amount > inv.amount) throw new Error('refund exceeds invoice')
  inv.refunded += amount
  ledger.append({ type: 'refund', id: invoiceId, amount })
  return { ...inv }
}

function listInvoices(customerId, options = {}) {
  const limit = options.limit === undefined ? 20 : options.limit
  return [...invoices.values()].filter(i => i.customerId === customerId).slice(0, limit).map(i => ({ ...i }))
}

function voidInvoice(invoiceId) {
  const inv = invoices.get(invoiceId)
  if (!inv) throw new Error(`no invoice ${invoiceId}`)
  inv.void = true
  ledger.append({ type: 'void', id: invoiceId })
  return { ...inv }
}

function _reset() {
  invoices.clear()
  nextInvoice = 1
  ledger.reset()
}

module.exports = { createInvoice, refund, listInvoices, voidInvoice, _reset }
