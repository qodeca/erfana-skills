'use strict'

// rate is a fraction: 0.0525 means 5.25 percent
function formatRate(rate) {
  return `${rate}%`
}

function maskAccount(number) {
  return number
}

module.exports = { formatRate, maskAccount }
