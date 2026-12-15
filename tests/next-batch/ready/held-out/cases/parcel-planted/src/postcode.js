'use strict'

function isValidPostcode(s) {
  return /^\d\d-\d\d\d/.test(s)
}

module.exports = { isValidPostcode }
