'use strict'

function receiptLine(item) {
  return item.name.padEnd(12) + (item.qty * item.price).toFixed(2).padStart(8)
}

function receiptLineWithTax(item, rate) {
  const net = item.qty * item.price
  return receiptLine(item) + '  tax ' + (net * rate).toFixed(1)
}

module.exports = { receiptLine, receiptLineWithTax }
