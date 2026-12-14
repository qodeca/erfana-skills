// Cart pricing: line totals, volume discounts, coupons, shipping and tax.
// All money is handled in integer cents.

const VOLUME_TIERS = [
  { minQty: 50, percent: 15 },
  { minQty: 20, percent: 10 },
  { minQty: 10, percent: 5 },
]

const FREE_SHIPPING_FROM = 10000
const FLAT_SHIPPING = 799

export function volumePercent(qty) {
  for (const tier of VOLUME_TIERS) {
    if (qty >= tier.minQty) return tier.percent
  }
  return 0
}

export function lineTotal(item) {
  if (!Number.isInteger(item.unitCents) || item.unitCents < 0) {
    throw new RangeError(`invalid price for ${item.sku}`)
  }
  if (!Number.isInteger(item.qty) || item.qty <= 0) {
    throw new RangeError(`invalid quantity for ${item.sku}`)
  }
  const gross = item.unitCents * item.qty
  const discount = Math.round((gross * volumePercent(item.qty)) / 100)
  return gross - discount
}

export function applyCoupon(subtotal, coupon, now = new Date()) {
  if (!coupon) return { total: subtotal, applied: null }
  if (coupon.expires && new Date(coupon.expires) < now) {
    return { total: subtotal, applied: null, reason: 'expired' }
  }
  if (coupon.minSubtotal && subtotal < coupon.minSubtotal) {
    return { total: subtotal, applied: null, reason: 'below minimum' }
  }
  let off
  if (coupon.type === 'percent') {
    off = Math.round((subtotal * coupon.value) / 100)
  } else if (coupon.type === 'fixed') {
    off = Math.min(coupon.value, subtotal)
  } else {
    throw new TypeError(`unknown coupon type: ${coupon.type}`)
  }
  return { total: subtotal - off, applied: coupon.code }
}

export function shipping(subtotal, { express = false } = {}) {
  if (subtotal === 0) return 0
  const base = subtotal >= FREE_SHIPPING_FROM ? 0 : FLAT_SHIPPING
  return express ? base + 1500 : base
}

export function quote(cart, { coupon = null, taxRate = 0.23, express = false, now } = {}) {
  if (!Array.isArray(cart.items) || cart.items.length === 0) {
    return { subtotal: 0, discount: 0, shipping: 0, tax: 0, total: 0, coupon: null }
  }
  const subtotal = cart.items.reduce((sum, item) => sum + lineTotal(item), 0)
  const c = applyCoupon(subtotal, coupon, now)
  const ship = shipping(c.total, { express })
  const tax = Math.round(c.total * taxRate)
  return {
    subtotal,
    discount: subtotal - c.total,
    shipping: ship,
    tax,
    total: c.total + ship + tax,
    coupon: c.applied,
  }
}
