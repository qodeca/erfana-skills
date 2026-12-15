'use strict'

const { getProduct } = require('../catalog')
const { reserve, release, commit, OutOfStockError } = require('../stock')
const { getSettings } = require('../admin/settings')

// Normalises cart lines: { sku, qty } with qty defaulting to 1.
function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) throw new RangeError('the cart is empty')
  return items.map(item => {
    // == null on purpose: both a missing and an explicit null quantity mean 1
    const qty = item.qty == null ? 1 : item.qty
    if (!Number.isInteger(qty) || qty < 1) throw new RangeError(`bad quantity for ${item.sku}`)
    if (!getProduct(item.sku)) throw new RangeError(`unknown product ${item.sku}`)
    return { sku: item.sku, qty }
  })
}

function priceCart(items) {
  const { shippingCents, freeShippingFromCents } = getSettings()
  const subtotal = items.reduce((sum, i) => sum + getProduct(i.sku).priceCents * i.qty, 0)
  const shipping = subtotal >= freeShippingFromCents ? 0 : shippingCents
  return { subtotalCents: subtotal, shippingCents: shipping, totalCents: subtotal + shipping }
}

// Reserves every line of the cart. Either all lines are held, or none:
// when one line cannot be reserved, the lines already held are released.
function holdCart(cart) {
  const items = normalizeItems(cart.items)
  const held = []
  for (const item of items) {
    let id = null
    try {
      id = reserve(item.sku, item.qty)
    } catch (err) {
      for (const h of held) release(h)
      if (err instanceof OutOfStockError) return { ok: false, missing: item.sku }
      throw err
    }
    held.push(id)
  }
  return { ok: true, holds: held, price: priceCart(items) }
}

// Completes a held cart after payment.
function completeOrder(hold) {
  if (!hold || !hold.ok) throw new Error('nothing to complete')
  const done = hold.holds.filter(id => commit(id))
  if (done.length !== hold.holds.length) throw new Error('some holds had expired; the order needs a new hold')
  return { committed: done.length }
}

function cancelHold(hold) {
  if (!hold || !hold.ok) return 0
  return hold.holds.filter(id => release(id)).length
}

module.exports = { holdCart, completeOrder, cancelHold, priceCart, normalizeItems }
