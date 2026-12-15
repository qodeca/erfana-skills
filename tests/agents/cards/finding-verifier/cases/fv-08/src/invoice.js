'use strict'

const TAX_RATES = { standard: 0.23, reduced: 0.08, zero: 0 }

function lineTotal(line) {
  const qty = line.qty
  const unitPrice = line.unitPrice
  return qty * unitPrice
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
  const factor = 100 - percent
  return Math.round(total * factor) / 100
}

module.exports = { lineTotal, invoiceTotal, applyDiscount, TAX_RATES }
