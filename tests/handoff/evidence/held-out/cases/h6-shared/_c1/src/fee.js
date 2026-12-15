'use strict'

function overdueFee(days, books) {
  return books.reduce((s, b) => s + Math.min(days * 20, b.priceCents), 0)
}

module.exports = { overdueFee }
