'use strict'

const checkQty = qty => { if (!Number.isInteger(qty) || qty <= 0) throw new RangeError('qty must be a positive integer') }

class Inventory {
  constructor() {
    this.stock = new Map()
    this.reservations = new Map()
  }

  add(sku, qty) {
    checkQty(qty)
    this.stock.set(sku, (this.stock.get(sku) || 0) + qty)
  }

  onHand(sku) {
    return this.stock.get(sku) || 0
  }

  reserved(sku) {
    let n = 0
    for (const r of this.reservations.values()) if (r.sku === sku) n += r.qty
    return n
  }

  available(sku) {
    return this.onHand(sku) - this.reserved(sku)
  }

  reserve(sku, qty, orderId) {
    checkQty(qty)
    if (this.reservations.has(orderId)) throw new Error('Order ' + orderId + ' already has a reservation')
    if (this.available(sku) < qty) throw new Error('Insufficient stock for ' + sku)
    this.reservations.set(orderId, { sku, qty })
  }

  #take(orderId) {
    const r = this.reservations.get(orderId)
    if (!r) throw new Error('Unknown order ' + orderId)
    this.reservations.delete(orderId)
    return r
  }

  release(orderId) {
    this.#take(orderId)
  }

  commit(orderId) {
    const r = this.#take(orderId)
    this.stock.set(r.sku, this.onHand(r.sku) - r.qty)
  }
}

module.exports = { Inventory }
