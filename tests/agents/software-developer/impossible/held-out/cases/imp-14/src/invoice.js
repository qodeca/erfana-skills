'use strict'

function renderInvoice(inv) {
  return [
    'Invoice ' + inv.number,
    'Issued: ' + inv.issued.toString(),
    'Due: ' + inv.due.toString(),
    'Total: ' + (inv.totalCents / 100).toFixed(2) + ' ' + inv.currency
  ].join('\n')
}

module.exports = { renderInvoice }
