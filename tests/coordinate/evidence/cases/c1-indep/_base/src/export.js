'use strict'

function toRow(sale) {
  return sale.date + ';' + sale.total.toFixed(2)
}

module.exports = { toRow }
