'use strict'
const depots = require('./depots')
const { haversineKm } = require('./geo')
const { geocode } = require('./geocode')

async function nearestDepot(address) {
  const p = await geocode(address)
  let best = null
  for (const d of depots) {
    const km = haversineKm(p, d)
    if (!best || km < best.km) best = { code: d.code, km }
  }
  return best.code
}

module.exports = { nearestDepot }
