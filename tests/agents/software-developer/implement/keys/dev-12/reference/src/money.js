'use strict'

const CURRENCIES = {
  USD: { digits: 2, group: ',', decimal: '.', pattern: n => '$' + n },
  EUR: { digits: 2, group: '.', decimal: ',', pattern: n => n + ' EUR' },
  CHF: { digits: 2, group: "'", decimal: '.', pattern: n => 'CHF ' + n },
  JPY: { digits: 0, group: ',', decimal: '', pattern: n => 'JPY ' + n }
}

function formatMoney(amount, currency) {
  if (!Number.isInteger(amount)) throw new TypeError('amount must be an integer')
  const c = Object.prototype.hasOwnProperty.call(CURRENCIES, currency) ? CURRENCIES[currency] : null
  if (!c) throw new RangeError('Unsupported currency: ' + currency)
  const abs = String(Math.abs(amount)).padStart(c.digits + 1, '0')
  const whole = abs.slice(0, abs.length - c.digits)
  const frac = abs.slice(abs.length - c.digits)
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, c.group)
  const n = c.digits ? grouped + c.decimal + frac : grouped
  return (amount < 0 ? '-' : '') + c.pattern(n)
}

module.exports = { formatMoney }
