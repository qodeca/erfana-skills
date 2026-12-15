'use strict'

const BASE = { 1: 4.9, 2: 5.9, 3: 6.9 }

// Base price of the zone plus 1.20 for every started kilogram above the first.
function shippingCost(grams, zone) {
  return Math.round((BASE[zone] + Math.max(0, Math.ceil(grams / 1000) - 1) * 1.2) * 100) / 100
}

module.exports = { shippingCost }
