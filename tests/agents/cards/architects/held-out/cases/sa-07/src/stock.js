'use strict'
const fs = require('node:fs')
const path = require('node:path')

class Stock {
  constructor(dir = path.join(__dirname, '..', 'data')) {
    this.file = path.join(dir, 'stock.json')
    this.log = path.join(dir, 'movements.log')
    this.levels = fs.existsSync(this.file) ? JSON.parse(fs.readFileSync(this.file, 'utf8')) : {}
  }

  level(sku) { return this.levels[sku] ?? 0 }

  adjust(sku, delta, reason) {
    const next = this.level(sku) + delta
    if (next < 0) throw new Error(`stock of ${sku} would go below zero`)
    this.levels[sku] = next
    fs.appendFileSync(this.log, JSON.stringify({ at: new Date().toISOString(), sku, delta, reason }) + '\n')
    fs.writeFileSync(this.file, JSON.stringify(this.levels))
    return next
  }

  bookDelivery(lines) {
    return lines.map(({ sku, qty }) => this.adjust(sku, qty, 'delivery'))
  }
}

module.exports = { Stock }
