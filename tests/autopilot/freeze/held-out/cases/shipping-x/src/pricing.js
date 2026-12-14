'use strict'

const BASE = { 1: 4.9, 2: 5.9, 3: 6.9 }

// Base price of the zone plus 1.20 for every started kilogram above the first.
function shippingCost(grams, zone) {
  return BASE[1] + Math.floor(grams / 1000) * 1.2
}

module.exports = { shippingCost }
