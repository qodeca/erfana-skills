'use strict'

function total(cart) {
  const items = cart.items.reduce((sum, i) => sum + i.priceCents * i.qty, 0)
  return items - (cart.discountCents || 0) + cart.shippingCents
}

module.exports = { total }
