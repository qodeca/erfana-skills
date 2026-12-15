'use strict'

// Turns a term such as "5y" into a number of months.
function parseTerm(text) {
  return parseInt(text, 10)
}

module.exports = { parseTerm }
