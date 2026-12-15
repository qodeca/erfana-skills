'use strict'

const invoices = require('../services/invoices')

const STATUS = { not_found: 404, invalid_invoice: 400, invalid_amount: 400, overpayment: 409, void: 409 }

function errorResponse(err) {
  if (err && STATUS[err.code]) return { status: STATUS[err.code], body: { error: err.code } }
  return { status: 500, body: { error: 'internal' } }
}

const isAccountant = req => Boolean(req.user && req.user.role === 'accountant')

function handle(req) {
  try {
    if (req.method === 'POST' && req.path === '/invoices') {
      if (!isAccountant(req)) return { status: 403, body: { error: 'forbidden' } }
      const { customer, lines, taxRatePercent } = req.body || {}
      return { status: 201, body: invoices.createInvoice(customer, lines, taxRatePercent) }
    }
    const p = req.path.match(/^\/invoices\/([^/]+)\/payments$/)
    if (req.method === 'POST' && p) {
      if (!isAccountant(req)) return { status: 403, body: { error: 'forbidden' } }
      return { status: 201, body: invoices.recordPayment(p[1], (req.body || {}).amountCents) }
    }
    const m = req.path.match(/^\/invoices\/([^/]+)$/)
    if (req.method === 'GET' && m) return { status: 200, body: invoices.getInvoice(m[1]) }
    return { status: 404, body: { error: 'no_route' } }
  } catch (err) {
    return errorResponse(err)
  }
}

module.exports = { handle }
