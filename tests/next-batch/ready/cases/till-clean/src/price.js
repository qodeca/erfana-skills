'use strict'

const { round2 } = require('./money')
const { rateOn } = require('./rates')

const today = () => new Date().toISOString().slice(0, 10)

function lineTotal(item, date = today()) {
  const rate = rateOn(item.vat || 'standard', date)
  return round2(item.price * (1 + rate))
}

function total(items) {
  return round2(items.reduce((sum, item) => sum + lineTotal(item), 0))
}

function applyCode(sum, code) {
  if (code === 'SAVE10') return round2(sum * 0.9)
  return sum
}

module.exports = { lineTotal, total, applyCode }
