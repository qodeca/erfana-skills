'use strict'

const MAX_TOTAL_DISCOUNT = 0.5
const GOLD_BONUS = 0.05

function couponValue(subtotal, coupon) {
  switch (coupon.type) {
    case 'percent':
      return (subtotal * coupon.value) / 100
    case 'fixed':
      return coupon.value
    default:
      throw new Error(`unknown coupon type: ${coupon.type}`)
  }
}

function isActive(coupon, now) {
  if (coupon.startsAt && now < new Date(coupon.startsAt)) return false
  if (coupon.expiresAt && now >= new Date(coupon.expiresAt)) return false
  return true
}

const cents = n => Math.round(n * 100) / 100

function priceCart(items, coupons = [], { now = new Date(), memberTier = null } = {}) {
  const subtotal = cents(items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0))
  const usable = coupons.filter(c => isActive(c, now) && subtotal >= (c.minSubtotal || 0))

  // Stackable coupons add up; an exclusive coupon is used alone, so take
  // whichever gives the customer more.
  const stacked = usable.filter(c => c.stackable).reduce((sum, c) => sum + couponValue(subtotal, c), 0)
  const bestExclusive = usable.filter(c => !c.stackable).reduce((best, c) => Math.max(best, couponValue(subtotal, c)), 0)

  let discount = Math.max(stacked, bestExclusive)
  if (memberTier === 'gold') discount += subtotal * GOLD_BONUS
  discount = cents(Math.min(discount, subtotal * MAX_TOTAL_DISCOUNT))
  return { subtotal, discount, total: cents(subtotal - discount) }
}

module.exports = { priceCart }
