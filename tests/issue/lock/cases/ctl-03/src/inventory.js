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

  count(sku) {
    return this.stock.get(sku) || 0
  }

  // [{ sku, qty }] sorted by sku
  list() {
    return [...this.stock].map(([sku, qty]) => ({ sku, qty })).sort((a, b) => a.sku.localeCompare(b.sku))
  }
}

module.exports = { Inventory }
