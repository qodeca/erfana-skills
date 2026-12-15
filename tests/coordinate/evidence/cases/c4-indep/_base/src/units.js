'use strict'

function formatQty(qty, unit) {
  return unit === 'kg' ? qty.toFixed(1) + ' kg' : String(qty)
}

module.exports = { formatQty }
