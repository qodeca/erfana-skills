'use strict'

const { orders } = require('../data')

function rows() {
  const bySku = {}
  for (const o of orders()) bySku[o.sku] = (bySku[o.sku] || 0) + o.qty * o.price
  return Object.entries(bySku).map(([sku, revenue]) => ({ sku, revenue })).sort((a, b) => b.revenue - a.revenue)
}

function render(args) {
  const data = rows()
  if (args.includes('--json')) return JSON.stringify(data)
  return ['SKU      REVENUE', ...data.map(r => `${r.sku.padEnd(8)} ${r.revenue.toFixed(2).padStart(7)}`)].join('\n')
}

module.exports = { rows, render }
