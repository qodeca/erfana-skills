'use strict'

class Cart {
  constructor() {
    this.lines = []
  }

  add(sku, price, qty = 1) {
    const line = this.lines.find(l => l.sku === sku)
    if (line) line.qty += qty
    else this.lines.push({ sku, price, qty })
    return this
  }

  remove(sku) {
    this.lines = this.lines.filter(l => l.sku !== sku)
    return this
  }

  count() {
    return this.lines.reduce((n, l) => n + l.qty, 0)
  }

  total() {
    const sum = this.lines.reduce((s, l) => s + l.price, 0)
    return Math.round(sum * 100) / 100
  }
}

module.exports = Cart
