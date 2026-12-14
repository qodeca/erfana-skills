'use strict'
const { formatMoney } = require('./money')

function receiptLine(item) {
  return item.name + ' ' + formatMoney(item.amount, item.currency)
}

module.exports = { receiptLine }
