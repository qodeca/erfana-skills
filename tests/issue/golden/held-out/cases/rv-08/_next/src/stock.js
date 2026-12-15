'use strict'

const crypto = require('node:crypto')

const levels = new Map()
const reservations = new Map()
const HOLD_MS = 15 * 60 * 1000

class OutOfStockError extends Error {
  constructor(sku, wanted, left) {
    super(`only ${left} of ${sku} left, ${wanted} wanted`)
    this.sku = sku
    this.status = 409
  }
}

function setLevel(sku, qty) {
  if (!Number.isInteger(qty) || qty < 0) throw new RangeError('stock level must be a whole number >= 0')
  levels.set(sku, { onHand: qty, reserved: 0 })
}

function available(sku) {
  const l = levels.get(sku)
  return l ? l.onHand - l.reserved : 0
}

// Holds qty units for HOLD_MS and returns the reservation id.
// Throws OutOfStockError when not enough units are available.
function reserve(sku, qty, now = Date.now()) {
  if (!Number.isInteger(qty) || qty < 1) throw new RangeError('quantity must be a whole number >= 1')
  const left = available(sku)
  if (left < qty) throw new OutOfStockError(sku, qty, left)
  levels.get(sku).reserved += qty
  const id = crypto.randomUUID()
  reservations.set(id, { id, sku, qty, expiresAt: now + HOLD_MS })
  return id
}

// Gives the units of one reservation back. Returns false for an unknown id.
function release(id) {
  const r = reservations.get(id)
  if (!r) return false
  const l = levels.get(r.sku)
  if (l) l.reserved = Math.max(0, l.reserved - r.qty)
  reservations.delete(id)
  return true
}

// Turns a reservation into a sale: the units leave the shelf for good.
function commit(id) {
  const r = reservations.get(id)
  if (!r) return false
  const l = levels.get(r.sku)
  l.reserved -= r.qty
  l.onHand -= r.qty
  reservations.delete(id)
  return true
}

// Releases every reservation whose hold has run out. Returns how many.
function expireReservations(now = Date.now()) {
  let n = 0
  for (const r of [...reservations.values()]) {
    if (r.expiresAt <= now) {
      release(r.id)
      n++
    }
  }
  return n
}

function reservationCount() {
  return reservations.size
}

module.exports = { setLevel, available, reserve, release, commit, expireReservations, reservationCount, OutOfStockError, HOLD_MS }
