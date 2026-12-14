'use strict'

const { orders, stock } = require('../data')

// Suggests how many to order: two weeks of sales, minus what is on hand.
function rows() {
  const sold = {}
  for (const o of orders()) sold[o.sku] = (sold[o.sku] || 0) + o.qty
  return Object.entries(stock())
    .map(([sku, onHand]) => ({ sku, suggest: Math.max(0, (sold[sku] || 0) * 2 - onHand) }))
    .filter(r => r.suggest > 0)
}

function render(args = []) {
  const data = rows()
  if (args.includes('--json')) return JSON.stringify(data)
  if (!data.length) return 'Nothing to reorder.'
  return data.map(r => `order ${r.suggest} x ${r.sku}`).join('\n')
}

module.exports = { rows, render }
