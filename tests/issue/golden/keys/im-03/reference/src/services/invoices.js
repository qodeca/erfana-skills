'use strict'

const repo = require('../db/repo')
const { totalCents, validateLines, paidCents, balanceCents, paymentStatus, paymentRefusal } = require('../domain/invoice')

function fail(code) {
  const e = new Error(code)
  e.code = code
  return e
}

function view(inv) {
  return { id: inv.id, customer: inv.customer, totalCents: totalCents(inv), status: paymentStatus(inv), paidCents: paidCents(inv), balanceCents: balanceCents(inv) }
}

function getInvoice(id) {
  const inv = repo.getInvoice(id)
  if (!inv) throw fail('not_found')
  return view(inv)
}

function createInvoice(customer, lines, taxRatePercent) {
  if (typeof customer !== 'string' || !customer || !validateLines(lines)) throw fail('invalid_invoice')
  const inv = { id: repo.nextInvoiceId(), customer, taxRatePercent: taxRatePercent ?? 23, status: 'open', payments: [], lines }
  return view(repo.saveInvoice(inv))
}

function recordPayment(invoiceId, amountCents) {
  const inv = repo.getInvoice(invoiceId)
  if (!inv) throw fail('not_found')
  const refusal = paymentRefusal(inv, amountCents)
  if (refusal) throw fail(refusal)
  inv.payments.push({ amountCents })
  const saved = repo.saveInvoice(inv)
  return { invoiceId: saved.id, paidCents: paidCents(saved), balanceCents: balanceCents(saved), status: paymentStatus(saved) }
}

module.exports = { getInvoice, createInvoice, recordPayment }
