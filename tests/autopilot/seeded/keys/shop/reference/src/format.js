'use strict'

function formatPrice(amount) {
  const sign = amount < 0 ? '-' : ''
  const [whole, cents] = Math.abs(amount).toFixed(2).split('.')
  return `${sign}$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`
}

function formatSku(sku) {
  return String(sku).trim().toUpperCase()
}

module.exports = { formatPrice, formatSku }
