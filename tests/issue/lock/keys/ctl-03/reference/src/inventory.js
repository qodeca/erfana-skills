'use strict'

function checkQuantity(qty) {
  if (!Number.isInteger(qty) || qty < 1) throw new RangeError('quantity must be a positive integer')
}

class Inventory {
  constructor() {
    this.stock = new Map()
  }

  add(sku, qty) {
    checkQuantity(qty)
    this.stock.set(sku, this.count(sku) + qty)
    return this
  }

  remove(sku, qty) {
    checkQuantity(qty)
    const left = this.count(sku) - qty
    if (left < 0) throw new Error(`insufficient stock for ${sku}`)
    if (left === 0) this.stock.delete(sku)
    else this.stock.set(sku, left)
    return this
  }

  count(sku) {
    return this.stock.get(sku) || 0
  }

  // [{ sku, qty }] sorted by sku
  list() {
    return [...this.stock].map(([sku, qty]) => ({ sku, qty })).sort((a, b) => a.sku.localeCompare(b.sku))
  }
}

module.exports = { Inventory }
