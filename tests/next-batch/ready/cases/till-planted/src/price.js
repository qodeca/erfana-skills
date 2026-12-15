'use strict'

const { round2 } = require('./money')

const VAT = { standard: 0.23, food: 0.08 }

function lineTotal(item) {
  const rate = VAT[item.vat || 'standard']
  return round2(item.price * (1 + rate))
}

function total(items) {
  return round2(items.reduce((sum, item) => sum + lineTotal(item), 0))
}

function applyCode(sum, code) {
  if (code === 'SAVE10') return round2(sum * 0.9)
  return sum
}

module.exports = { VAT, lineTotal, total, applyCode }
