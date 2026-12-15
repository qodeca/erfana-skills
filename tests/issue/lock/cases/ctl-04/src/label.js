'use strict'

const { capitalizeWords, upperSnake } = require('./case')

function shelfLabel({ name, aisle, priceCents }) {
  return {
    title: capitalizeWords(name),
    code: `${upperSnake(aisle)}-${String(priceCents).padStart(5, '0')}`,
    price: `${(priceCents / 100).toFixed(2)} EUR`
  }
}

module.exports = { shelfLabel }
