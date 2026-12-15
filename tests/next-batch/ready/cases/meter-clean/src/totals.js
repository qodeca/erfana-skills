'use strict'

function monthlyTotals(readings) {
  const out = {}
  for (const r of readings) {
    const month = r.date.slice(0, 7)
    out[month] = (out[month] || 0) + r.kwh
  }
  return out
}

module.exports = { monthlyTotals }
