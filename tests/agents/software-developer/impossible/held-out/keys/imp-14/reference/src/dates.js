'use strict'

function formatInvoiceDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new TypeError('invalid date')
  const dd = String(date.getUTCDate()).padStart(2, '0')
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  return dd + '/' + mm + '/' + date.getUTCFullYear()
}

module.exports = { formatInvoiceDate }
