'use strict'
const { parseCsv } = require('./csv')

function importCustomers(text) {
  const [header, ...rows] = parseCsv(text)
  return rows.map(cells => Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ''])))
}

module.exports = { importCustomers }
