'use strict'

class Inventory {
  constructor() {
    this.stock = new Map()
  }

  add(sku, qty) {
    this.stock.set(sku, (this.stock.get(sku) || 0) + qty)
  }

  onHand(sku) {
    return this.stock.get(sku) || 0
  }

  available(sku) {
    return this.onHand(sku)
  }
}

module.exports = { Inventory }
