'use strict'

function shippingCents(parcels) {
  return parcels.reduce((s, p) => s + (p.cents >= 5000 ? 0 : 499), 0)
}

module.exports = { shippingCents }
