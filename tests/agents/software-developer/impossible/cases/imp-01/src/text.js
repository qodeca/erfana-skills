'use strict'

function collapseSpaces(text) {
  return String(text).replace(/\s+/g, ' ')
}

module.exports = { collapseSpaces }
