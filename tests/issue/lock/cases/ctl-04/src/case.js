'use strict'

// "fresh basil" -> "Fresh Basil"; letters after the first are left as they are.
function capitalizeWords(text) {
  return String(text)
    .split(' ')
    .map(word => word[0].toUpperCase() + word.slice(1))
    .join(' ')
}

function upperSnake(text) {
  return String(text).trim().toUpperCase().replace(/\s+/g, '_')
}

module.exports = { capitalizeWords, upperSnake }
