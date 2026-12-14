'use strict'

// Parses CSV text into an array of rows (arrays of strings).
function parse(text) {
  const rows = []
  let row = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\r' && text[i + 1] === '\n') continue
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return rows
}

// Rows as objects keyed by the header row.
function parseObjects(text) {
  const [header, ...rows] = parse(text)
  return rows.map(r => Object.fromEntries(header.map((h, i) => [h, r[i] === undefined ? '' : r[i]])))
}

function stringify(rows) {
  return rows.map(r => r.map(c => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n')
}

module.exports = { parse, parseObjects, stringify }
