'use strict'

function lineTotal(line) {
  return line.price * line.qty
}

function applyDiscount(amount, percent) {
  return amount - amount * percent / 100
}

function withVat(amount, ratePercent) {
  return Number((amount * (1 + ratePercent / 100)).toFixed(2))
}

function cartTotal(lines, { discountPercent = 0, vatPercent = 23 } = {}) {
  const net = lines.reduce((s, l) => s + lineTotal(l), 0)
  return withVat(applyDiscount(net, discountPercent), vatPercent)
}

module.exports = { lineTotal, applyDiscount, withVat, cartTotal }
