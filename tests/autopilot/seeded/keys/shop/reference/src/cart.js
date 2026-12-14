'use strict'

const CODES = { SAVE10: 10, WELCOME5: 5 }

class Cart {
  constructor() {
    this.lines = []
    this.code = null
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

  applyCode(code) {
    if (!Object.prototype.hasOwnProperty.call(CODES, code)) throw new Error(`Unknown code: ${code}`)
    this.code = code
    return this
  }

  total() {
    let sum = this.lines.reduce((s, l) => s + l.price * l.qty, 0)
    if (this.code) sum = sum * (1 - CODES[this.code] / 100)
    return Math.round(sum * 100) / 100
  }
}

module.exports = Cart
