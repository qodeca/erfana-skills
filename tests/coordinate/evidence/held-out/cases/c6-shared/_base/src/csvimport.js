'use strict'

function parseAmount(text) {
  return Number(text.replace(',', '.'))
}

module.exports = { parseAmount }
