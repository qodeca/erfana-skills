'use strict'
const { toCents } = require('./round')

function exportLine(entry) {
  const cents = toCents(entry.mills)
  return [entry.iban, entry.name, (cents / 100).toFixed(2)].join(';')
}

module.exports = { exportLine }
