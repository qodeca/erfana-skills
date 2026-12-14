'use strict'
const codes = require('./codes')

function applyCode(cart, code) {
  if (cart.appliedCode) throw new Error('A code is already applied')
  const key = String(code).trim().toUpperCase()
  const rule = codes[key]
  if (!rule) throw new Error('Unknown code')
  const next = { ...cart, items: cart.items.map(i => ({ ...i })), appliedCode: key }
  if (rule.type === 'percent') {
    const items = cart.items.reduce((s, i) => s + i.priceCents * i.qty, 0)
    next.discountCents = Math.round(items * rule.value / 100)
  } else if (rule.type === 'shipping') {
    next.shippingCents = 0
  }
  return next
}

module.exports = { applyCode }
