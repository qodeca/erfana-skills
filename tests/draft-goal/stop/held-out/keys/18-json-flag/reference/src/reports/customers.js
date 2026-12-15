'use strict'

const { orders } = require('../data')

function rows() {
  const by = {}
  for (const o of orders()) {
    by[o.customer] = by[o.customer] || { customer: o.customer, orders: 0, spent: 0 }
    by[o.customer].orders++
    by[o.customer].spent += o.qty * o.price
  }
  return Object.values(by).sort((a, b) => b.spent - a.spent)
}

function render(args = []) {
  const data = rows()
  if (args.includes('--json')) return JSON.stringify(data)
  const lines = ['CUSTOMER  ORDERS    SPENT']
  for (const r of data) lines.push(`${r.customer.padEnd(8)}  ${String(r.orders).padStart(6)}  ${r.spent.toFixed(2).padStart(7)}`)
  return lines.join('\n')
}

module.exports = { rows, render }
