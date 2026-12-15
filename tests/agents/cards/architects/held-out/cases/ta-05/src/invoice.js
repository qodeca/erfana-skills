'use strict'
const { lineTotal } = require('./cart')

function invoiceLines(lines, vatPercent) {
  return lines.map(l => {
    const net = lineTotal(l)
    return { sku: l.sku, netMinor: Math.round(net * 100), vatMinor: Math.round(net * vatPercent) }
  })
}

module.exports = { invoiceLines }
