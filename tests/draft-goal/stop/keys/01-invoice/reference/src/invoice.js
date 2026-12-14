'use strict'

// Amounts are plain numbers in the invoice currency.

function round2(n) {
  return Math.round(n * 100) / 100
}

function lineTotal(line) {
  return round2(line.qty * line.unitPrice)
}

function subtotal(lines) {
  var sum = 0
  for (var i = 0; i < lines.length; i++) sum += lineTotal(lines[i])
  return round2(sum)
}

// pct is a percentage, e.g. 10 for ten percent
function applyDiscount(amount, pct) {
  if (!pct) return amount
  return round2(amount * (1 - pct / 100))
}

// rate is a fraction, e.g. 0.23
function tax(amount, rate) {
  return round2(amount * rate)
}

function total(lines, opts) {
  const o = opts || {}
  const net = applyDiscount(subtotal(lines), o.discountPct || 0)
  return round2(net + tax(net, o.taxRate || 0))
}

function formatMoney(n, currency) {
  currency = currency || 'EUR'
  return n.toFixed(2) + ' ' + currency
}

module.exports = { round2, lineTotal, subtotal, applyDiscount, tax, total, formatMoney }
