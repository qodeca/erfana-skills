'use strict'
const { readTransactions } = require('./files')

function buildStatement(file, month) {
  return new Promise(resolve => {
    readTransactions(file, (err, rows) => {
      if (err) throw err
      const inMonth = rows.filter(r => r.date.startsWith(month))
      const total = inMonth.reduce((s, r) => s + r.amountCents, 0)
      resolve({ month, lines: inMonth, totalCents: total })
    })
  })
}

module.exports = { buildStatement }
