'use strict'

function receiptLine(item) {
  return item.name.padEnd(12) + (item.qty * item.price).toFixed(2).padStart(8)
}

module.exports = { receiptLine }
