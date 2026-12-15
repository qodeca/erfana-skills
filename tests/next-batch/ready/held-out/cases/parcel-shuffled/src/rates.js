'use strict'

function price(kg) {
  if (kg <= 1) return 9.99
  if (kg < 5) return 14.99
  return 24.99
}

module.exports = { price }
