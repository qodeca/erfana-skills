'use strict'

function parseCsvLine(line) {
  const [sku, qty] = line.split(',')
  return { sku: sku.trim(), qty: Number(qty) }
}

module.exports = { parseCsvLine }
