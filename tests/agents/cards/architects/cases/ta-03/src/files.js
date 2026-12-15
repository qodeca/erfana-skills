'use strict'
const fs = require('node:fs')

function readTransactions(file, cb) {
  fs.readFile(file, 'utf8', (err, text) => {
    if (err) return cb(err)
    let rows
    try {
      rows = text.trim().split('\n').slice(1).map(line => {
        const [date, description, amount] = line.split(',')
        return { date, description, amountCents: Math.round(Number(amount) * 100) }
      })
    } catch (e) {
      return cb(e)
    }
    cb(null, rows)
  })
}

module.exports = { readTransactions }
