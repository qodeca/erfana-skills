'use strict'

const HEADER = ['id', 'date', 'customer', 'total', 'note']

function field(value) {
  const s = String(value)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function exportOrders(orders) {
  const lines = [HEADER.join(',')]
  for (const o of orders) lines.push([o.id, o.date, o.customer, o.total.toFixed(2), o.note || ''].map(field).join(','))
  return lines.join('\n') + '\n'
}

module.exports = { exportOrders }
