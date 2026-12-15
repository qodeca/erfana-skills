'use strict'

// Each rate lists the dates it applies from, oldest first.
const RATES = {
  standard: [{ from: '2000-01-01', rate: 0.23 }],
  food: [{ from: '2000-01-01', rate: 0.08 }],
}

function rateOn(name, date) {
  let rate
  for (const r of RATES[name]) if (r.from <= date) rate = r.rate
  return rate
}

module.exports = { RATES, rateOn }
