'use strict'

// Zone by the first two postcode digits; anything not listed is zone A.
const ZONES = { '15': 'B', '20': 'B', '35': 'B', '70': 'B', '80': 'B' }
const SURCHARGE = { A: 0, B: 3 }

function zoneOf(postcode) {
  return ZONES[String(postcode).slice(0, 2)] || 'A'
}

module.exports = { ZONES, SURCHARGE, zoneOf }
