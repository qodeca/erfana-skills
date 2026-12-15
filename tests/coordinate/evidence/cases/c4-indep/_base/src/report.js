'use strict'

function stockLine(item) {
  return item.sku + ' ' + String(item.qty).padStart(5)
}

module.exports = { stockLine }
