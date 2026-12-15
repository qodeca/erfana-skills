'use strict'

const { SURCHARGE } = require('./zones')

function price(kg, zone = 'A') {
  let base
  if (kg <= 1) base = 9.99
  else if (kg < 5) base = 14.99
  else base = 24.99
  return Math.round((base + SURCHARGE[zone]) * 100) / 100
}

module.exports = { price }
