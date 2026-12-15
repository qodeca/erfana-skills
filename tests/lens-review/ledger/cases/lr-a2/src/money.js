'use strict'

// Amounts are integer minor units (cents) everywhere in the service.
const CURRENCIES = { EUR: 2, USD: 2, PLN: 2, JPY: 0 }

function assertCurrency(code) {
  if (!Object.prototype.hasOwnProperty.call(CURRENCIES, code)) {
    throw new Error(`unsupported currency: ${code}`)
  }
}

function toMinor(amount, currency) {
  assertCurrency(currency)
  const digits = CURRENCIES[currency]
  return Math.round(Number(amount) * 10 ** digits)
}

function fromMinor(minor, currency) {
  assertCurrency(currency)
  const digits = CURRENCIES[currency]
  return (minor / 10 ** digits).toFixed(digits)
}

// Rate in basis points (1 bp = 0.01 %), rounded half up to the minor unit.
function applyRate(minor, basisPoints) {
  return Math.round((minor * basisPoints) / 10000)
}

// Splits an amount into parts that differ by at most one minor unit and sum to the amount.
function splitEvenly(minor, parts) {
  if (!Number.isInteger(parts) || parts < 1) throw new Error('parts must be a positive integer')
  const base = Math.floor(minor / parts)
  let remainder = minor - base * parts
  const out = []
  for (let i = 0; i < parts; i++) {
    out.push(base + (remainder > 0 ? 1 : 0))
    if (remainder > 0) remainder--
  }
  return out
}

function sum(values) {
  return values.reduce((acc, v) => acc + v, 0)
}

function format(minor, currency) {
  return `${fromMinor(minor, currency)} ${currency}`
}

module.exports = { CURRENCIES, assertCurrency, toMinor, fromMinor, applyRate, splitEvenly, sum, format }
