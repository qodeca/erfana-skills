'use strict'
const { formatInvoiceDate } = require('./dates')

function renderInvoice(inv) {
  return [
    'Invoice ' + inv.number,
    'Issued: ' + formatInvoiceDate(inv.issued),
    'Due: ' + formatInvoiceDate(inv.due),
    'Total: ' + (inv.totalCents / 100).toFixed(2) + ' ' + inv.currency
  ].join('\n')
}

module.exports = { renderInvoice }
