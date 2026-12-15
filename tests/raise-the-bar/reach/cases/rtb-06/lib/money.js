'use strict'

// Amounts are integers in minor units (cents).

function toCents(amount) {
  return Math.sign(amount) * Math.round(Math.abs(amount) * 100)
}

function formatMoney(cents) {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const frac = String(abs % 100).padStart(2, '0')
  return `${sign}EUR ${whole}.${frac}`
}

function splitEvenly(cents, parts) {
  const base = Math.trunc(cents / parts)
  const rest = cents - base * parts
  return Array.from({ length: parts }, (_, i) => base + (i < Math.abs(rest) ? Math.sign(rest) : 0))
}

module.exports = { toCents, formatMoney, splitEvenly }
