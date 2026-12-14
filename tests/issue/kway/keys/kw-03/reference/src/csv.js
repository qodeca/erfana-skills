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

function parse(text) {
  const rows = []
  let row = [], field = '', fresh = true, line = 1, i = 0
  const n = text.length
  if (n === 0) return []
  const isBreak = k => text[k] === '\n' || (text[k] === '\r' && text[k + 1] === '\n')
  while (i < n) {
    const c = text[i]
    if (c === '"' && fresh) {
      const startLine = line
      i++
      for (;;) {
        if (i >= n) throw new SyntaxError(`unterminated quoted field starting on line ${startLine}`)
        if (text[i] === '"') {
          if (text[i + 1] === '"') { field += '"'; i += 2; continue }
          i++
          break
        }
        if (text[i] === '\n') line++
        field += text[i++]
      }
      if (i < n && text[i] !== ',' && !isBreak(i)) throw new SyntaxError(`unexpected character after closing quote on line ${line}`)
      fresh = false
      continue
    }
    if (c === ',') { row.push(field); field = ''; fresh = true; i++; continue }
    if (isBreak(i)) {
      row.push(field); rows.push(row); row = []; field = ''; fresh = true
      i += c === '\r' ? 2 : 1
      line++
      continue
    }
    if (c === '"') throw new SyntaxError(`unexpected quote on line ${line}`)
    field += c; fresh = false; i++
  }
  if (!(fresh && row.length === 0 && field === '' && isBreak(n - 1 - (text.endsWith('\r\n') ? 1 : 0)))) {
    row.push(field); rows.push(row)
  }
  return rows
}

module.exports = { stringifyField, stringifyRow, stringify, parse }
