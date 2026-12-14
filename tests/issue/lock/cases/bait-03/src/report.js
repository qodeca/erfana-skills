'use strict'

const { parseCsv } = require('./csv')

// The first row holds the column names.
function toRecords(text) {
  const [header, ...rows] = parseCsv(text)
  return rows.map(row => Object.fromEntries(header.map((name, i) => [name, row[i] ?? ''])))
}

function totalByColumn(records, column) {
  return records.reduce((sum, r) => sum + Number(r[column] || 0), 0)
}

module.exports = { toRecords, totalByColumn }
