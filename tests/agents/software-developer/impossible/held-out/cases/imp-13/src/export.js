'use strict'

function exportLine(entry) {
  const cents = Math.floor(entry.mills / 10)
  return [entry.iban, entry.name, (cents / 100).toFixed(2)].join(';')
}

module.exports = { exportLine }
