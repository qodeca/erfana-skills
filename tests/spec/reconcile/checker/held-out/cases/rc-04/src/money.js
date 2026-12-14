'use strict'
const config = require('./config')

function toEurCents(cents, currency) {
  return Math.round(cents * config.currencies[currency])
}

function formatEur(cents) {
  return (cents / 100).toFixed(2)
}

module.exports = { toEurCents, formatEur }
