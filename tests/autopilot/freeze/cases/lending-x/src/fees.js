'use strict'

function lateFee(daysLate) {
  return daysLate * 5
}

module.exports = { lateFee }
