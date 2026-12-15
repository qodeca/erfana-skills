'use strict'

function stringifyField(value) {
  const s = String(value)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function stringifyRow(fields) {
  return fields.map(stringifyField).join(',')
}

// Rows are joined with CRLF, as RFC 4180 asks.
function stringify(rows) {
  return rows.map(stringifyRow).join('\r\n')
}

module.exports = { stringifyField, stringifyRow, stringify }
