'use strict'

// Zone by the first digit of the postcode: 0-3 zone 1, 4-6 zone 2, 7-9 zone 3.
function zoneFor(postcode) {
  const d = Number(postcode[0])
  return d <= 3 ? 1 : d <= 6 ? 2 : 3
}

function isValidPostcode(text) {
  return typeof text === 'string' && /^\d{5}$/.test(text)
}

module.exports = { zoneFor, isValidPostcode }
