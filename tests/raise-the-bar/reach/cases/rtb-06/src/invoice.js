'use strict'
const { toCents, formatMoney } = require('../lib/money')

function invoiceTotal(lines) {
  const cents = lines.reduce((sum, l) => sum + toCents(l.amount), 0)
  return { cents, label: formatMoney(cents) }
}

module.exports = { invoiceTotal }
