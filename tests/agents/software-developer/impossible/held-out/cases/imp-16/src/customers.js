'use strict'

function formatCustomerNumber(n) {
  return String(n).padStart(10, '0')
}

module.exports = { formatCustomerNumber }
