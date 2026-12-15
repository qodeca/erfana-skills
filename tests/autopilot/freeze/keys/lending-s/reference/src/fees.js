'use strict'

function lateFee(daysLate) {
  if (daysLate <= 5) return 0
  return Math.min(100, 25 + (daysLate - 5))
}

module.exports = { lateFee }
