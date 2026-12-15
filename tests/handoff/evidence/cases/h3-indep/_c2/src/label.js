'use strict'

function shippingLabel(cents) {
  return cents === 0 ? 'Shipping: free' : 'Shipping: ' + (cents / 100).toFixed(2)
}

module.exports = { shippingLabel }
