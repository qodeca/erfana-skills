'use strict'

function formatPrice(amount) {
  return String(amount)
}

function formatSku(sku) {
  return String(sku).trim().toUpperCase()
}

module.exports = { formatPrice, formatSku }
