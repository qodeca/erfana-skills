'use strict'
function shippingCost(total, country) {
  if (country !== 'PL') return 25
  if (total >= 200) return 0
  return 12.99
}
module.exports = { shippingCost }
