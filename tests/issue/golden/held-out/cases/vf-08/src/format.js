'use strict'

// 1250 -> "12.50", -5 -> "-0.05". No thousands separators: the finance
// spreadsheet reads plain numbers.
function formatMoney(cents) {
  if (!Number.isInteger(cents)) throw new TypeError('cents must be a whole number')
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

module.exports = { formatMoney }
