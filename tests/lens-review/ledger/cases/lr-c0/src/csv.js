'use strict'

// Writes one CSV cell. Text that a spreadsheet would run as a formula gets a leading quote.
function cell(value) {
  let s = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  if (/[",\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`
  return s
}

function row(values) {
  return values.map(cell).join(',')
}

function toCsv(header, rows) {
  return [row(header), ...rows.map(row)].join('\r\n') + '\r\n'
}

// Parses RFC 4180 CSV with quoted fields, doubled quotes and CRLF or LF line ends.
function parse(text) {
  const rows = []
  let fields = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        quoted = false
      } else {
        field += ch
      }
      continue
    }
    if (ch === '"' && field === '') {
      quoted = true
    } else if (ch === ',') {
      fields.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      fields.push(field)
      rows.push(fields)
      fields = []
      field = ''
    } else {
      field += ch
    }
  }
  if (field !== '' || fields.length > 0) {
    fields.push(field)
    rows.push(fields)
  }
  return rows
}

module.exports = { cell, row, toCsv, parse }
