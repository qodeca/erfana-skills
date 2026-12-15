'use strict'

function showAmount(amount, unit) {
  return Number(amount.toPrecision(2)) + ' ' + unit
}

module.exports = { showAmount }
