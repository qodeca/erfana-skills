'use strict'

function formatAmount(n) {
  return String(n)
}

function parseAmount(text) {
  return parseFloat(text)
}

module.exports = { formatAmount, parseAmount }
