'use strict'

const { entries } = require('./entries')

const fmt = n => (Math.round(n * 100) / 100).toFixed(2)

function exportMonth(month) {
  const rows = entries.filter(e => e.date.slice(0, 7) === month)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id))
  const total = rows.reduce((s, e) => s + e.amount, 0)
  return ['date,account,description,amount', ...rows.map(e => `${e.date},${e.account},${e.description},${fmt(e.amount)}`), `TOTAL,,,${fmt(total)}`].join('\n') + '\n'
}

module.exports = { exportMonth }
