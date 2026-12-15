'use strict'

// rate is a fraction: 0.0525 means 5.25 percent
function formatRate(rate) {
  return `${(rate * 100).toFixed(2)}%`
}

function maskAccount(number) {
  const s = String(number)
  return s.length <= 4 ? s : '*'.repeat(s.length - 4) + s.slice(-4)
}

module.exports = { formatRate, maskAccount }
