'use strict'

const repo = require('../db/repo')
const { totalCents, validateLines } = require('../domain/invoice')

function fail(code) {
  const e = new Error(code)
  e.code = code
  return e
}

function view(inv) {
  return { id: inv.id, customer: inv.customer, totalCents: totalCents(inv), status: inv.status }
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

module.exports = { getInvoice, createInvoice }
