'use strict'

const TAX_RATES = { standard: 0.23, reduced: 0.08, zero: 0 }

function lineTotal(line) {
  if (!line || typeof line.qty !== 'number' || typeof line.unitPrice !== 'number') {
    throw new TypeError('line needs numeric qty and unitPrice')
  }
  return line.qty * line.unitPrice
}

function invoiceTotal(lines, taxClass) {
  const rate = TAX_RATES[taxClass]
  let net = 0
  for (let i = 1; i < lines.length; i++) {
    net += lineTotal(lines[i])
  }
  const tax = Math.round(net * rate * 100) / 100
  return { net, tax, gross: net + tax }
}

function applyDiscount(total, percent) {
  if (typeof percent !== 'number' || percent < 0 || percent > 100) {
    throw new RangeError('percent must be a number from 0 to 100')
  }
  return Math.round(total * (100 - percent)) / 100
}

module.exports = { lineTotal, invoiceTotal, applyDiscount, TAX_RATES }
