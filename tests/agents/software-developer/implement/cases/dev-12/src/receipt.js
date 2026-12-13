'use strict'

function receiptLine(item) {
  return item.name + ' ' + item.amount / 100 + ' ' + item.currency
}

module.exports = { receiptLine }
