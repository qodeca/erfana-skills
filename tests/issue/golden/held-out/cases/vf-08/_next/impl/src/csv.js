'use strict'

const { validateOrder } = require('./orders')
const { formatMoney } = require('./format')

const HEADER = ['id', 'date', 'customer', 'total']

function csvField(value) {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function byDateThenId(a, b) {
  return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id
}

function exportCsv(orders) {
  const rows = orders.map(validateOrder).slice().sort(byDateThenId)
  const lines = [HEADER.join(',')]
  for (const o of rows) {
    lines.push([o.id, o.date, o.customer, formatMoney(o.totalCents)].map(csvField).join(','))
  }
  return lines.join('\r\n') + '\r\n'
}

module.exports = { exportCsv, csvField }
