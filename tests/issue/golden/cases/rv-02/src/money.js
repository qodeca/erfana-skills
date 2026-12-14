'use strict'

// "12.34" -> 1234. Accepts at most two decimals.
function toCents(text) {
  if (typeof text !== 'string' || !/^-?[0-9]+(\.[0-9]{1,2})?$/.test(text)) throw new TypeError(`not an amount: ${text}`)
  const [whole, frac = ''] = text.replace('-', '').split('.')
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0'))
  return text.startsWith('-') ? -cents : cents
}

// 1234 -> "12.34"
function formatCents(cents) {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

module.exports = { toCents, formatCents }
