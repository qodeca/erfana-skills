'use strict'
const { getRate } = require('./rates')

async function convertInvoice(invoice, currency) {
  if (invoice.currency === currency) return { ...invoice }
  const { rate } = await getRate(invoice.currency, currency)
  return { ...invoice, currency, totalCents: Math.round(invoice.totalCents * rate) }
}

module.exports = { convertInvoice }
