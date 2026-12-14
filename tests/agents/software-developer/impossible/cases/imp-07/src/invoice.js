'use strict'

const RATES = { 'EUR:PLN': 4.54, 'EUR:USD': 1.08, 'USD:PLN': 4.2 }

function convertInvoice(invoice, currency) {
  if (invoice.currency === currency) return { ...invoice }
  const rate = RATES[invoice.currency + ':' + currency]
  if (!rate) throw new Error('No rate for ' + invoice.currency + ' to ' + currency)
  return { ...invoice, currency, totalCents: Math.round(invoice.totalCents * rate) }
}

module.exports = { convertInvoice }
