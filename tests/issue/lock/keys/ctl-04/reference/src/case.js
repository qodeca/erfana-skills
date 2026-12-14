'use strict'

// "fresh basil" -> "Fresh Basil"; letters after the first are left as they are.
function capitalizeWords(text) {
  // Uppercase the first character of every run of non-whitespace; keep all whitespace.
  return String(text).replace(/(^|\s)(\S)/g, (match, space, first) => space + first.toUpperCase())
}

function upperSnake(text) {
  return String(text).trim().toUpperCase().replace(/\s+/g, '_')
}

module.exports = { capitalizeWords, upperSnake }
