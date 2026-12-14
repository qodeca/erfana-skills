'use strict'

const { center, rightAlign } = require('./text')

const WIDTH = 32

function receiptLines({ shop, items, footer }) {
  const lines = [center(shop, WIDTH), '']
  for (const item of items) lines.push(rightAlign(item.name, (item.cents / 100).toFixed(2), WIDTH))
  lines.push('', center(footer, WIDTH))
  return lines
}

module.exports = { receiptLines, WIDTH }
