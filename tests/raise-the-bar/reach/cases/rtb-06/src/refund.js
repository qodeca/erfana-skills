'use strict'
const { toCents, formatMoney, splitEvenly } = require('../lib/money')

function refundLines(amount, installments) {
  return splitEvenly(-toCents(amount), installments).map(formatMoney)
}

module.exports = { refundLines }
