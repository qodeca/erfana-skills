'use strict'

function shippingCents(parcels, discountCents = 0) {
  const total = parcels.reduce((s, p) => s + p.cents, 0)
  return total >= 5000 ? 0 : parcels.length * 499
}

module.exports = { shippingCents }
