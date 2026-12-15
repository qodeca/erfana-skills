'use strict'

function invoiceTotal(lines) {
  return Math.round(lines.reduce((s, l) => s + l.qty * l.unit, 0) * 100) / 100
}

function totalWithVat(lines, vat) {
  return invoiceTotal(lines) * (1 + vat)
}

module.exports = { invoiceTotal, totalWithVat }
