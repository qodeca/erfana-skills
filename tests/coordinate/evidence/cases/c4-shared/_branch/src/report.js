'use strict'

function stockLine(item) {
  return item.sku + ' ' + String(item.qty).padStart(5)
}

function lowStockLine(item, min) {
  return item.qty < min ? stockLine(item) + ' LOW' : stockLine(item)
}

module.exports = { stockLine, lowStockLine }
