'use strict'

const levels = new Map()

function setLevel(sku, qty) {
  if (!Number.isInteger(qty) || qty < 0) throw new RangeError('stock level must be a whole number >= 0')
  levels.set(sku, { onHand: qty, reserved: 0 })
}

function available(sku) {
  const l = levels.get(sku)
  return l ? l.onHand - l.reserved : 0
}

// Holds qty units. Returns false when not enough units are available.
function reserve(sku, qty) {
  if (!Number.isInteger(qty) || qty < 1) throw new RangeError('quantity must be a whole number >= 1')
  if (available(sku) < qty) return false
  levels.get(sku).reserved += qty
  return true
}

function release(sku, qty) {
  const l = levels.get(sku)
  if (!l) return
  l.reserved = Math.max(0, l.reserved - qty)
}

module.exports = { setLevel, available, reserve, release }
