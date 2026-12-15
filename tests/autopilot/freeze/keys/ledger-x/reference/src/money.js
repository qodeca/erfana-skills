'use strict'

function formatAmount(n) {
  const sign = n < 0 ? '-' : ''
  const [int, dec] = Math.abs(n).toFixed(2).split('.')
  return `${sign}${int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${dec}`
}

function parseAmount(text) {
  const m = /^(-)?\$?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?$/.exec(String(text).trim())
  if (!m) return NaN
  const v = Number(m[2].replace(/,/g, '') + (m[3] || ''))
  return m[1] ? -v : v
}

module.exports = { formatAmount, parseAmount }
