'use strict'

// 1234 -> '12.34', -5 -> '-0.05'
function formatCents(cents) {
  if (!Number.isInteger(cents)) throw new TypeError(`cents must be an integer: ${cents}`)
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

function sumCents(list) {
  return list.reduce((a, b) => a + b, 0)
}

module.exports = { formatCents, sumCents }
