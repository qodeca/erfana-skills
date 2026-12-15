'use strict'
function applyCoupon(total, coupon) {
  if (!coupon) return total
  if (coupon.expires && new Date(coupon.expires) < new Date()) return total
  if (coupon.minTotal && total < coupon.minTotal) return total
  const off = coupon.percent ? total * coupon.percent / 100 : coupon.amount
  return Math.max(0, Math.round((total - off) * 100) / 100)
}
module.exports = { applyCoupon }
