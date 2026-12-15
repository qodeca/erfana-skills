'use strict'

// Splits one CSV line into its fields.
function parseCsvLine(line) {
  return String(line).split(',')
}

function parseCsv(text) {
  return String(text).split(/\r?\n/).filter(line => line.length > 0).map(parseCsvLine)
}

module.exports = { parseCsvLine, parseCsv }
