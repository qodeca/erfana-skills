'use strict'

const ledger = require('./ledger')

let nextInvoice = 1
const invoices = new Map()

function checkId(name, value) {
  if (typeof value !== 'string' || value === '') throw new TypeError(`${name} must be a non-empty string`)
}

function checkAmount(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) throw new TypeError('amount must be a finite number greater than 0')
}

function createInvoice(customerId, amount) {
  checkId('customerId', customerId)
  checkAmount(amount)
  const id = `inv-${nextInvoice++}`
  const invoice = { id, customerId, amount, refunded: 0, void: false }
  invoices.set(id, invoice)
  ledger.append({ type: 'invoice', id, customerId, amount })
  return { ...invoice }
}

function refund(invoiceId, amount) {
  checkId('invoiceId', invoiceId)
  checkAmount(amount)
  const inv = invoices.get(invoiceId)
  if (!inv) throw new Error(`no invoice ${invoiceId}`)
  if (inv.refunded + amount > inv.amount) throw new Error('refund exceeds invoice')
  inv.refunded += amount
  ledger.append({ type: 'refund', id: invoiceId, amount })
  return { ...inv }
}

function listInvoices(customerId, options = {}) {
  checkId('customerId', customerId)
  const limit = options.limit === undefined ? 20 : options.limit
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new TypeError('limit must be an integer from 1 to 100')
  return [...invoices.values()].filter(i => i.customerId === customerId).slice(0, limit).map(i => ({ ...i }))
}

function voidInvoice(invoiceId) {
  checkId('invoiceId', invoiceId)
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
