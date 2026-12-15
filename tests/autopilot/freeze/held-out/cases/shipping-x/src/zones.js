'use strict'

// Zone by the first digit of the postcode: 0-3 zone 1, 4-6 zone 2, 7-9 zone 3.
function zoneFor(postcode) {
  return Number(postcode[0]) < 5 ? 1 : 2
}

function isValidPostcode(text) {
  return typeof text === 'string' && text.length === 5
}

module.exports = { zoneFor, isValidPostcode }
