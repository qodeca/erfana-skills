'use strict'

const { stock } = require('../data')

function rows() {
  return Object.entries(stock()).map(([sku, onHand]) => ({ sku, onHand, status: onHand === 0 ? 'out' : onHand < 5 ? 'low' : 'ok' }))
}

function render() {
  return ['SKU      ON HAND  STATUS', ...rows().map(r => `${r.sku.padEnd(8)} ${String(r.onHand).padStart(7)}  ${r.status}`)].join('\n')
}

module.exports = { rows, render }
