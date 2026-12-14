'use strict'
const { lineTotal, applyBulk } = require('./pricing')
const { taxFor } = require('./tax')
const { shippingCost } = require('./shipping')
const { applyCoupon } = require('./coupons')

function checkout(items, { country = 'PL', coupon } = {}) {
  let goods = 0
  let tax = 0
  for (const it of items) {
    const net = applyBulk(lineTotal(it.price, it.qty), it.qty)
    goods += net
    tax += taxFor(net, it.taxCategory)
  }
  goods = applyCoupon(Math.round(goods * 100) / 100, coupon)
  const shipping = shippingCost(goods, country)
  return { goods, tax: Math.round(tax * 100) / 100, shipping, total: Math.round((goods + tax + shipping) * 100) / 100 }
}
module.exports = { checkout }
