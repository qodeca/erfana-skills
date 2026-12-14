'use strict'
const RATES = { standard: 0.23, reduced: 0.08, zero: 0 }
function taxFor(amount, category = 'standard') {
  if (!(category in RATES)) throw new Error(`unknown tax category ${category}`)
  return Math.round(amount * RATES[category] * 100) / 100
}
module.exports = { taxFor, RATES }
