'use strict'

function shippingLabel(cents) {
  return 'Shipping: ' + (cents / 100).toFixed(2)
}

module.exports = { shippingLabel }
